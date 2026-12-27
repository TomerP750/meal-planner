import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  PasswordHasher,
  TokenService,
  type TokenPair,
} from '@nestjs/authentication';
import { FoodsService } from '../foods/foods.service';
import {
  getWeekStartDate,
  utcDateToIsoDate,
  type UserDto,
} from '@mealplanner/shared';
import { MealPlansService } from '../meal-plans/meal-plans.service';
import { toUserDto } from '../users/user-dto.mapper';
import { DEMO_USER_EMAIL } from '../users/users.constants';
import { UsersRepository } from '../users/users.repository';
import type { SignInDto, SignUpDto } from './auth.schemas';
import type { AuthSession } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly foodsService: FoodsService,
    private readonly mealPlansService: MealPlansService,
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
   * Signs a visitor in to the shared demo user, with a meal plan for the current week.
   * 404 if the demo user was not seeded.
   */
  async startDemo(): Promise<AuthSession> {
    const demoUser = await this.usersRepository.findByEmail(DEMO_USER_EMAIL);
    if (!demoUser) {
      throw new NotFoundException('The demo is not available right now');
    }
    const currentWeekStartDate = getWeekStartDate(utcDateToIsoDate(new Date()));
    await this.mealPlansService.copyNewestPlanToEmptyWeek(
      demoUser.id,
      currentWeekStartDate,
    );
    const tokens: TokenPair = await this.tokenService.issue(demoUser.id, {
      method: 'demo',
    });
    return { tokens, user: toUserDto(demoUser) };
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
