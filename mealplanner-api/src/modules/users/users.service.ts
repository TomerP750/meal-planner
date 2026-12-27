import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { UserDto } from '@mealplanner/shared';
import { toUserDto } from './user-dto.mapper';
import { DEMO_USER_EMAIL } from './users.constants';
import type { ChangePasswordDto, UpdateAccountDto } from './users.schemas';
import { UsersRepository } from './users.repository';

// Sign-up is not here: AuthService.signUp creates the user and its rows in one write.
@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  /** The user without passwordHash. 404 if the account no longer exists (deleted while its token was still valid). */
  async getById(userId: string): Promise<UserDto> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toUserDto(user);
  }

  /**
   * Updates the allowed account fields and returns the user without passwordHash.
   * A missing account (404) or a taken email (409) is answered by PrismaExceptionFilter.
   * 403 for the demo user.
   */
  async updateAccount(
    userId: string,
    data: UpdateAccountDto,
  ): Promise<UserDto> {
    await this.assertNotDemoUser(userId);
    return toUserDto(await this.usersRepository.update(userId, data));
  }

  /**
   * Replaces the password after checking the current one, then signs the user out of every device,
   * so a session stolen with the old password stops working. The current access token still works
   * until it expires; after that the user signs in again with the new password.
   * 400 if the new password and its confirmation differ or the current password is wrong
   * (not 401, which the web app reads as an expired session); 404 if the account no longer exists.
   */
  async changePassword(
    userId: string,
    { currentPassword, newPassword, confirmNewPassword }: ChangePasswordDto,
  ): Promise<void> {
    if (newPassword !== confirmNewPassword) {
      throw new BadRequestException(
        'New password and confirmation do not match',
      );
    }
    const user = await this.usersRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const isCurrentPasswordCorrect: boolean = await this.passwordHasher.verify(
      currentPassword,
      user.passwordHash,
    );
    if (!isCurrentPasswordCorrect) {
      throw new BadRequestException('Current password is incorrect');
    }
    const newPasswordHash: string = await this.passwordHasher.hash(newPassword);
    await this.usersRepository.updatePassword(userId, newPasswordHash);
    await this.tokenService.revokeAll(userId);
  }

  /** Signs the user out everywhere and deletes the account with its data. 403 for the demo user. */
  async deleteAccount(userId: string): Promise<void> {
    await this.assertNotDemoUser(userId);
    await this.tokenService.revokeAll(userId);
    await this.usersRepository.delete(userId);
  }

  // Every visitor shares this account. Its password needs no check: nobody knows the current one.
  private async assertNotDemoUser(userId: string): Promise<void> {
    const user = await this.usersRepository.findById(userId);
    if (user?.email === DEMO_USER_EMAIL) {
      throw new ForbiddenException('The demo account cannot be changed');
    }
  }
}
