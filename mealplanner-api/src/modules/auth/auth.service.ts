import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  PasswordHasher,
  TokenService,
  type TokenPair,
} from '@nestjs/authentication';
import { FoodsService } from '../foods/foods.service';
import type { UserDto } from '@mealplanner/shared';
import { toUserDto } from '../users/user-dto.mapper';
import { UsersRepository } from '../users/users.repository';
import type { SignInDto, SignUpDto } from './auth.schemas';
import type { AuthSession } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly foodsService: FoodsService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  /** Checks the credentials and starts a session. 401 for a wrong email or password. */
  async signIn({ email, password }: SignInDto): Promise<AuthSession> {
    const userId: string | null = await this.findUserIdByCredentials(
      email,
      password,
    );
    if (!userId) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const user: UserDto = await this.findExistingUser(userId);
    return this.startPasswordSession(user);
  }

  /**
   * Creates the account with its body measurements and planner settings, then signs the new user in.
   * 400 if an avoided catalog food does not exist, 409 if the email is taken.
   */
  async signUp(signUp: SignUpDto): Promise<AuthSession> {
    await this.foodsService.assertCatalogFoodsExist(
      signUp.plannerSettings.foodsToAvoid.catalogFoodIds,
    );
    const passwordHash: string = await this.passwordHasher.hash(
      signUp.account.password,
    );
    const createdUser = await this.usersRepository.createWithProfile(
      signUp,
      passwordHash,
    );
    if (!createdUser) {
      throw new ConflictException('Email already registered');
    }
    return this.startPasswordSession(toUserDto(createdUser));
  }

  /**
   * Signs out one device by revoking its refresh-token family. Succeeds even for an
   * unknown token, so the response doesn't reveal which tokens exist.
   */
  async signOut(refreshToken: string): Promise<void> {
    await this.tokenService.revoke(refreshToken);
  }

  /**
   * Spends the refresh token and returns a new token pair with the signed-in user.
   * The library throws RefreshTokenError (401) for an invalid, expired or reused token;
   * a reused one also revokes its whole family. 401 if the account no longer exists,
   * without spending the token.
   */
  async refresh(refreshToken: string): Promise<AuthSession> {
    // Asserted wider than null: TypeScript doesn't see the mapper below assign it.
    let refreshedUser = null as UserDto | null;
    const tokens: TokenPair = await this.tokenService.refresh(refreshToken, {
      // The claims mapper is the only place the library gives the token's user id.
      // The claims are returned unchanged; a throw here refuses the refresh.
      claims: async (currentClaims, userId) => {
        refreshedUser = await this.findExistingUser(userId);
        return currentClaims;
      },
    });
    if (!refreshedUser) {
      throw new UnauthorizedException('Session user not found');
    }
    return { tokens, user: refreshedUser };
  }

  /**
   * The user's id, or null for a wrong email or password. verify() checks a dummy
   * hash when there is no user, so response time doesn't reveal which emails exist.
   */
  private async findUserIdByCredentials(
    email: string,
    password: string,
  ): Promise<string | null> {
    const credentials =
      await this.usersRepository.findCredentialsByEmail(email);
    const isPasswordCorrect: boolean = await this.passwordHasher.verify(
      password,
      credentials?.passwordHash,
    );
    if (!isPasswordCorrect || !credentials) {
      return null;
    }
    return credentials.id;
  }

  /** 401, not 404: the account behind a session or a just-checked password was deleted. */
  private async findExistingUser(userId: string): Promise<UserDto> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Session user not found');
    }
    return toUserDto(user);
  }

  private async startPasswordSession(user: UserDto): Promise<AuthSession> {
    const tokens: TokenPair = await this.tokenService.issue(user.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
    });
    return { tokens, user };
  }
}
