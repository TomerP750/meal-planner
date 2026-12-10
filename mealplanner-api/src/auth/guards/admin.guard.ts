import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '../../generated/prisma/enums';
import type { Request } from 'express';

/**
 * Allows only admins: `@UseGuards(AdminGuard)` on a route or controller.
 * Relies on the global AuthGuard, which runs first and sets `request.user`.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<Request>();

    // No user means AuthGuard did not run before this guard.
    if (!user) {
      throw new UnauthorizedException();
    }
    if (user.role !== Role.ADMIN) {
      throw new ForbiddenException();
    }
    return true;
  }
}
