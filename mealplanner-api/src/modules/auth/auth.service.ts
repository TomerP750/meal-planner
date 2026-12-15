import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService, type TokenPair } from '@nestjs/authentication';
import { CatalogFoodsRepository } from '../foods/catalog-foods.repository';
import type { UserDto } from '../users/dto/user.dto';
import { UsersRepository } from '../users/users.repository';
import type { SignInDto, SignUpDto } from './auth.schemas';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly catalogFoodsRepository: CatalogFoodsRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async signIn({ email, password }: SignInDto) {
    const userId: string | null = await this.findUserIdByCredentials(email, password);
    if (!userId) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issuePasswordTokens(userId);
  }

  /**
   * Creates the account with every onboarding step, then signs the new user in.
   * 400 if an avoided catalog food does not exist, 409 if the email is taken.
   */
  async signUp(signUp: SignUpDto) {
    await this.assertCatalogFoodsExist(signUp.foodsToAvoid.catalogFoodIds);
    const passwordHash: string = await this.passwordHasher.hash(signUp.account.password);
    const createdUser: UserDto | null = await this.usersRepository.createWithProfile(signUp, passwordHash);
    if (!createdUser) {
      throw new ConflictException('Email already registered');
    }
    return this.issuePasswordTokens(createdUser.id);
  }

  /**
   * Signs out one device by revoking its refresh-token family. Succeeds even for an
   * unknown token, so the response doesn't reveal which tokens exist.
   */
  async signOut(refreshToken: string): Promise<void> {
    await this.tokenService.revoke(refreshToken);
  }

  /**
   * Spends the refresh token and returns a new access token and refresh token.
   * The library throws RefreshTokenError (401) for an invalid, expired or reused token;
   * a reused one also revokes its whole family.
   */
  refresh(refreshToken: string): Promise<TokenPair> {
    return this.tokenService.refresh(refreshToken);
  }

  /**
   * The user's id, or null for a wrong email or password. verify() checks a dummy
   * hash when there is no user, so response time doesn't reveal which emails exist.
   */
  private async findUserIdByCredentials(email: string, password: string): Promise<string | null> {
    const credentials = await this.usersRepository.findCredentialsByEmail(email);
    const isPasswordCorrect: boolean = await this.passwordHasher.verify(password, credentials?.passwordHash);
    if (!isPasswordCorrect || !credentials) {
      return null;
    }
    return credentials.id;
  }

  // The sign-up schema already rejects duplicate ids, so every id must match one row.
  private async assertCatalogFoodsExist(catalogFoodIds: string[]): Promise<void> {
    if (catalogFoodIds.length === 0) {
      return;
    }
    const existingCount: number = await this.catalogFoodsRepository.countByIds(catalogFoodIds);
    if (existingCount !== catalogFoodIds.length) {
      throw new BadRequestException('Some foods to avoid are not in the catalog');
    }
  }

  private issuePasswordTokens(userId: string) {
    return this.tokenService.issue(userId, { method: 'password', claims: { amr: ['pwd'] } });
  }
  
}
