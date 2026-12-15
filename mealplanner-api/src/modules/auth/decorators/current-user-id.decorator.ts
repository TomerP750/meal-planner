import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

export const CurrentUserId = createParamDecorator(
  (_data: never, context: ExecutionContext): string => {
    const { user } = context.switchToHttp().getRequest<Request>();

    // Only happens on @Public() routes, which have no acting user.
    if (!user) {
      throw new UnauthorizedException();
    }
    return user.id;
  },
);
