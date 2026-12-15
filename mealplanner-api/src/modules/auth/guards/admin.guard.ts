import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '../../../generated/prisma/enums';
import type { Request } from 'express';

// Relies on the global authentication guard having set request.user first.
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<Request>();

    if (!user) {
      throw new UnauthorizedException();
    }
    if (user.role !== Role.ADMIN) {
      throw new ForbiddenException();
    }
    return true;
  }
}
