import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService, type TokenPair } from '@nestjs/authentication';
import type { User } from '../generated/prisma/client';
import type { UserDto } from '../users/dto/user.dto';
import { UsersRepository } from '../users/users.repository';
import type { SignInDto, SignUpDto } from './auth.schemas';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async signIn({ email, password }: SignInDto) {
    const authenticatedUser: UserDto | null = await this.findUserByCredentials(email, password);
    if (!authenticatedUser) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issuePasswordTokens(authenticatedUser.id);
  }

  /** Creates the account with every onboarding step, then signs the new user in. 409 if the email is taken. */
  async signUp(signUp: SignUpDto) {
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

  async resetPassword() {
    
  }

  /**
   * The user, or null for a wrong email or password. verify() checks a dummy
   * hash when there is no user, so response time doesn't reveal which emails exist.
   */
  private async findUserByCredentials(email: string, password: string): Promise<UserDto | null> {
    const userWithPassword: User | null = await this.usersRepository.findByEmailWithPassword(email);
    const isPasswordCorrect: boolean = await this.passwordHasher.verify(password, userWithPassword?.passwordHash);
    if (!isPasswordCorrect || !userWithPassword) {
      return null;
    }

    const { passwordHash, ...userWithoutPassword }: User = userWithPassword;
    const safeUser: UserDto = userWithoutPassword;
    return safeUser;
  }

  private issuePasswordTokens(userId: string) {
    return this.tokenService.issue(userId, { method: 'password', claims: { amr: ['pwd'] } });
  }
  
}
