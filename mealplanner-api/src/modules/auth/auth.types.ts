import type { Role } from '../../generated/prisma/enums';

export interface AuthenticatedUser {
  id: string;
  role: Role;
}

// Adds `user` to Express's Request type.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
