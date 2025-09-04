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
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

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

    const result = await this.authService.login(loginDto, ipAddress, userAgent);

    // MUHIM: Cookie'lar uchun to'g'ri sozlamalar
    const cookieOptions = {
      httpOnly: true,
      secure: false, // Development uchun false
      sameSite: 'lax' as const,
      path: '/', // Barcha path'lar uchun
      domain: 'localhost', // Explicit domain
      maxAge: 30 * 60 * 1000, // 30 minutes
    };

    res.cookie('access_token', result.accessToken, cookieOptions);
    res.cookie('refresh_token', result.refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // Return JSON response
    return res.json({
      success: true,
      user: result.user,
      sessionId: result.sessionId,
      redirectUrl,
    });
  }

  @Get('validate')
  async validate(@Req() req: Request) {
    console.log('=== VALIDATE REQUEST ===');
    console.log('Cookies:', req.cookies);
    console.log('Headers:', req.headers);

    let token = req.cookies?.access_token;

    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }

    if (!token) {
      console.log('No token found');
      return { valid: false };
    }

    const user = await this.authService.validateToken(token);

    console.log('Validation result:', !!user);

    return {
      valid: !!user,
      user,
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() req: any) {
    console.log('=== ME REQUEST ===');
    console.log('User:', req.user);

    return {
      user: req.user,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res() res: Response) {
    console.log('=== LOGOUT REQUEST ===');

    // Get session ID from token
    let token = req.cookies?.access_token;
    if (token) {
      try {
        const decoded: any = this.authService.decodeToken(token);
        if (decoded?.sid) {
          await this.authService.logout(decoded.sid);
        }
      } catch (error) {
        console.error('Error decoding token:', error);
      }
    }

    // Clear ALL cookies properly
    const clearOptions = {
      httpOnly: true,
      secure: false,
      sameSite: 'lax' as const,
      path: '/',
      domain: 'localhost',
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
        secure: false,
        sameSite: 'lax' as const,
        path: '/',
        domain: 'localhost',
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
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token',
      });
    }
  }
}
