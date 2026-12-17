import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import type { User } from '../../../generated/prisma/client';
import { UsersRepository } from '../../users/users.repository';

@Injectable()
export class JwtAuth extends JwtBearerProvider<Omit<User, 'passwordHash'>> {
  constructor(
    private readonly usersRepository: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    // The key, issuer and audience come from the `accessToken` options.
    super({ realm: 'mealplanner' });
    registry.registerProvider(this);
  }

  // Runs after the signature, exp, iss and aud are checked.
  // Returning null (the user was deleted) rejects the token.
  validate({ sub }: JwtClaims) {
    return sub ? this.usersRepository.findById(sub) : null;
  }
}
