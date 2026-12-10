import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

/**
 * Injects the id of the acting user that AuthGuard attached to the request:
 * `getMe(@CurrentUserId() userId: string)`.
 * Not for @Public() routes: they have no acting user.
 */
export const CurrentUserId = createParamDecorator(
  (_data: never, context: ExecutionContext): string => {
    const { user } = context.switchToHttp().getRequest<Request>();

    // Fails loudly if used on a route that AuthGuard let through as @Public().
    if (!user) {
      throw new UnauthorizedException();
    }
    return user.id;
  },
);
