import { Injectable } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { REFRESH_TOKEN_LIFETIME_MS } from './auth.constants';

// Sets, reads and clears the httpOnly cookie that carries the refresh token.
@Injectable()
export class RefreshTokenCookieHelper {
  private readonly cookieName = 'refresh_token';

  // secure: HTTPS only; browsers treat localhost as secure, so dev still works.
  // sameSite strict: never sent on requests from other sites
  // path: sent only to the auth routes, not to every API call.
  private readonly cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/api/auth',
  };

  set(response: Response, refreshToken: string): void {
    response.cookie(this.cookieName, refreshToken, {
      ...this.cookieOptions,
      maxAge: REFRESH_TOKEN_LIFETIME_MS,
    });
  }

  /** The refresh token the browser sent, or null when there is none. */
  read(request: Request): string | null {
    const refreshToken: unknown = request.cookies?.[this.cookieName];
    return typeof refreshToken === 'string' && refreshToken !== ''
      ? refreshToken
      : null;
  }

  // Same name, path and flags as set(), or the browser treats it as another cookie and keeps this one.
  clear(response: Response): void {
    response.clearCookie(this.cookieName, this.cookieOptions);
  }
}
