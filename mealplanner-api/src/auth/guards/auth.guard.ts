import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth.types';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * Registered globally (APP_GUARD in AppModule): every route needs a valid
 * access token unless it is marked @Public(). Attaches the acting user to
 * `request.user` for @CurrentUserId() and AdminGuard.
 *
 * Blueprint: token verification is not implemented yet, so every non-public
 * request is rejected (fails closed) until verifyToken is written.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // The route's own @Public() wins over its controller's.
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();

    const token = this.extractBearerToken(request);
    if (!token) {
      throw new UnauthorizedException();
    }

    request.user = await this.verifyToken(token);
    return true;
  }

  /** Reads the token from `Authorization: Bearer <token>`. */
  private extractBearerToken(request: Request): string | undefined {
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    return scheme === 'Bearer' && token ? token : undefined;
  }

  /**
   * TODO: verify the token's signature and expiry, and map its payload to
   * { id, role }. Throw UnauthorizedException when it is invalid.
   */
  // eslint-disable-next-line @typescript-eslint/require-await, @typescript-eslint/no-unused-vars
  private async verifyToken(token: string): Promise<AuthenticatedUser> {
    throw new UnauthorizedException();
  }
}
