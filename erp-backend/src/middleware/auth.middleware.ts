import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { CacheService } from '../cache/cache.service';
import * as jwt from 'jsonwebtoken';

export interface AuthUser {
  id: string;
  username: string;
  sessionId: string;
  role: {
    name: string;
    permissions: Record<string, string[]>;
  };
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  private readonly logger = new Logger(AuthMiddleware.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly cacheService: CacheService,
  ) {}

  async use(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      // Get token
      let token = req.cookies?.access_token;

      if (!token) {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          token = authHeader.substring(7);
        }
      }

      if (!token) {
        throw new UnauthorizedException('No token provided');
      }

      // Decode token to get session ID
      const decoded: any = jwt.decode(token);
      if (!decoded || !decoded.sid) {
        throw new UnauthorizedException('Invalid token format');
      }

      const sessionId = decoded.sid;

      // Check cache for ERP permissions
      let erpPermissions = await this.cacheService.getERPPermissions(sessionId);

      if (!erpPermissions) {
        // Cache miss - validate with auth server
        this.logger.debug(
          `Cache miss for session ${sessionId}, calling auth server`,
        );

        const authServerUrl =
          process.env.AUTH_SERVER_URL || 'http://localhost:4000';
        const validateUrl = `${authServerUrl}/api/auth/validate`;

        const response = await firstValueFrom(
          this.httpService.get(validateUrl, {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 5000,
          }),
        );

        if (!response.data.valid || !response.data.user) {
          throw new UnauthorizedException('Invalid token');
        }

        // Extract ERP permissions
        erpPermissions = response.data.user.role.permissions.erp || {};

        // Cache ERP permissions
        await this.cacheService.setERPPermissions(
          sessionId,
          erpPermissions || {},
        );
      }

      // Attach user to request
      req.user = {
        id: decoded.sub,
        username: decoded.username,
        sessionId: sessionId,
        role: {
          name: decoded.role,
          permissions: erpPermissions || {},
        },
      };

      next();
    } catch (error) {
      this.logger.error('Auth middleware error:', error.message);
      throw new UnauthorizedException('Authentication failed');
    }
  }
}
