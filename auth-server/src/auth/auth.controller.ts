import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { ConfigService } from '@nestjs/config';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
    @Res() res: Response,
    @Query('redirect') redirectUrl?: string,
  ) {
    const ipAddress = req.ip || '127.0.0.1';
    const userAgent = req.get('User-Agent');

    this.logger.log(`Login attempt for user: ${loginDto.username}`);

    const result = await this.authService.login(loginDto, ipAddress, userAgent);

    const cookieOptions = {
      httpOnly: true,
      secure: this.configService.get('NODE_ENV') === 'production',
      sameSite: 'lax' as const,
      path: '/',
      domain: this.configService.get('COOKIE_DOMAIN', 'localhost'),
      maxAge: 30 * 60 * 1000, // 30 minutes
    };

    res.cookie('access_token', result.accessToken, cookieOptions);
    res.cookie('refresh_token', result.refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    this.logger.log(`User ${loginDto.username} logged in successfully`);

    return res.json({
      success: true,
      user: result.user,
      sessionId: result.sessionId,
      redirectUrl,
    });
  }

  @Get('validate')
  async validate(@Req() req: Request) {
    let token = req.cookies?.access_token;

    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }

    if (!token) {
      return { valid: false };
    }

    const user = await this.authService.validateToken(token);

  

    return {
      valid: !!user,
      user,
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() req: any) {
    return {
      user: req.user,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res() res: Response) {
    let token = req.cookies?.access_token;
    if (token) {
      try {
        const decoded: any = this.authService.decodeToken(token);
        if (decoded?.sid) {
          await this.authService.logout(decoded.sid);
          this.logger.log(`Session ${decoded.sid} logged out`);
        }
      } catch (error) {
        this.logger.error('Error decoding token during logout:', error);
      }
    }

    const clearOptions = {
      httpOnly: true,
      secure: this.configService.get('NODE_ENV') === 'production',
      sameSite: 'lax' as const,
      path: '/',
      domain: this.configService.get('COOKIE_DOMAIN', 'localhost'),
    };

    res.clearCookie('access_token', clearOptions);
    res.clearCookie('refresh_token', clearOptions);

    return res.json({
      success: true,
      message: 'Logged out successfully',
    });
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Res() res: Response) {
    const refreshToken = req.cookies?.refresh_token;

    if (!refreshToken) {
      return res.status(401).json({ message: 'No refresh token' });
    }

    try {
      const ipAddress = req.ip || '127.0.0.1';
      const result = await this.authService.refreshToken(
        refreshToken,
        ipAddress,
      );

      const cookieOptions = {
        httpOnly: true,
        secure: this.configService.get('NODE_ENV') === 'production',
        sameSite: 'lax' as const,
        path: '/',
        domain: this.configService.get('COOKIE_DOMAIN', 'localhost'),
        maxAge: 30 * 60 * 1000,
      };

      res.cookie('access_token', result.accessToken, cookieOptions);
      res.cookie('refresh_token', result.refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return res.json({
        success: true,
        user: result.user,
        sessionId: result.sessionId,
      });
    } catch (error) {
      this.logger.error('Refresh token error:', error);
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token',
      });
    }
  }
}
