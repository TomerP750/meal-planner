import type { Role } from '../generated/prisma/enums';

/** The acting user, as AuthGuard puts it on the request. Never taken from the client. */
export interface AuthenticatedUser {
  id: string;
  role: Role;
}

// Adds `user` to Express's Request, so guards and decorators can use the plain Request type.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
