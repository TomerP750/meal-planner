import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { Public, RefreshTokenError } from '@nestjs/authentication';
import type { AuthDto } from '@mealplanner/shared';
import type { Request, Response } from 'express';
import { minutes, Throttle } from '@nestjs/throttler';
import {
  signInSchema,
  signUpSchema,
  type SignInDto,
  type SignUpDto,
} from './auth.schemas';
import { AuthService } from './auth.service';
import type { AuthSession } from './auth.types';
import { RefreshTokenCookieHelper } from './refresh-token-cookie.helper';

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly refreshTokenCookie: RefreshTokenCookieHelper,
  ) {}

  @Throttle({
    default: { limit: 30, ttl: minutes(15) },
    account: { limit: 5, ttl: minutes(15) },
  })
  @Public()
  @Post('sign-in')
  @HttpCode(200)
  async signIn(
    @Body({ schema: signInSchema }) body: SignInDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthDto> {
    const session: AuthSession = await this.authService.signIn(body);
    return this.sendSession(response, session);
  }

  @Public()
  @Post('sign-up')
  async signUp(
    @Body({ schema: signUpSchema }) body: SignUpDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthDto> {
    const session: AuthSession = await this.authService.signUp(body);
    return this.sendSession(response, session);
  }

  // No body: every visitor gets the same shared demo user.
  @Throttle({ default: { limit: 30, ttl: minutes(15) } })
  @Public()
  @Post('start-demo')
  @HttpCode(200)
  async startDemo(
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthDto> {
    const session: AuthSession = await this.authService.startDemo();
    return this.sendSession(response, session);
  }

  // Public: the access token may already be expired; the refresh cookie identifies the session.
  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthDto> {
    const currentRefreshToken = this.refreshTokenCookie.read(request);
    if (!currentRefreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }
    let session: AuthSession;
    try {
      session = await this.authService.refresh(currentRefreshToken);
    } catch (error) {
      // Invalid, expired or reused: the cookie will never work again, so stop the browser sending it.
      if (error instanceof RefreshTokenError) {
        this.refreshTokenCookie.clear(response);
      }
      throw error;
    }
    return this.sendSession(response, session);
  }

  // Public: signing out must work even after the access token expired.
  // Always 204, with or without a cookie, so the response reveals nothing.
  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const refreshToken = this.refreshTokenCookie.read(request);
    if (refreshToken) {
      await this.authService.signOut(refreshToken);
    }
    this.refreshTokenCookie.clear(response);
  }

  // The refresh token goes only in its httpOnly cookie; the body carries the access token and the user.
  private sendSession(
    response: Response,
    { tokens, user }: AuthSession,
  ): AuthDto {
    this.refreshTokenCookie.set(response, tokens.refreshToken);
    return { accessToken: tokens.accessToken, user };
  }
}
