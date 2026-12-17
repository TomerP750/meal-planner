import type { TokenPair } from '@nestjs/authentication';
import type { UserDto } from '@mealplanner/shared';
import type { Role } from '../../generated/prisma/enums';

export interface AuthenticatedUser {
  id: string;
  role: Role;
}

/** What sign-in, sign-up and refresh produce: the tokens to hand out and the signed-in user. */
export interface AuthSession {
  tokens: TokenPair;
  user: UserDto;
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
