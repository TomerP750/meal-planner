import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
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
    const authenticatedUser = await this.findUserByCredentials(email, password);
    if (!authenticatedUser) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issuePasswordTokens(authenticatedUser.id);
  }

  /** Creates the account with every onboarding step, then signs the new user in. 409 if the email is taken. */
  async signUp(signUp: SignUpDto) {
    const passwordHash = await this.passwordHasher.hash(signUp.account.password);
    const createdUser = await this.usersRepository.createWithProfile(signUp, passwordHash);
    if (!createdUser) {
      throw new ConflictException('Email already registered');
    }
    return this.issuePasswordTokens(createdUser.id);
  }

  /**
   * The user, or null for a wrong email or password. verify() checks a dummy
   * hash when there is no user, so response time doesn't reveal which emails exist.
   */
  private async findUserByCredentials(email: string, password: string): Promise<UserDto | null> {
    const userWithPassword = await this.usersRepository.findByEmailWithPassword(email);
    const isPasswordCorrect = await this.passwordHasher.verify(password, userWithPassword?.passwordHash);
    if (!isPasswordCorrect || !userWithPassword) {
      return null;
    }

    const { passwordHash, ...userWithoutPassword } = userWithPassword;
    return userWithoutPassword;
  }

  private issuePasswordTokens(userId: string) {
    return this.tokenService.issue(userId, { method: 'password', claims: { amr: ['pwd'] } });
  }
}
