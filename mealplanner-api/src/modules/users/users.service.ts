import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { detectContentType, InjectDisk, StorageDisk } from '@nestjs/storage';
import { AVATAR_CONTENT_TYPES, type UserDto } from '@mealplanner/shared';
import { toUserDto } from './user-dto.mapper';
import { DEMO_USER_EMAIL } from './users.constants';
import type { ChangePasswordDto, UpdateAccountDto } from './users.schemas';
import { UsersRepository } from './users.repository';


@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
    @InjectDisk('avatars') private readonly avatarsDisk: StorageDisk,
  ) { }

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
   * Replaces the user's photo. 400 if the file is not a JPG or PNG; 403 for the demo user;
   * 404 if the account no longer exists.
   */
  async uploadAvatar(userId: string, image: Buffer): Promise<UserDto> {
    await this.assertNotDemoUser(userId);
    // A deleted account's token works until it expires: don't store a file for it.
    await this.getById(userId);

    // Read from the file's bytes: the type the browser sends can be faked.
    const contentType = detectContentType(image);
    if (!contentType || !AVATAR_CONTENT_TYPES.includes(contentType)) {
      throw new BadRequestException('Upload a JPG or PNG image');
    }

    await this.avatarsDisk.put(userId, image, { contentType });

    const avatarUrl = `${this.avatarsDisk.url(userId)}?v=${Date.now()}`;
    return toUserDto(
      await this.usersRepository.updateAvatarUrl(userId, avatarUrl),
    );
  }


  async changePassword(userId: string, dto: ChangePasswordDto,): Promise<void> {

    const { newPassword, confirmNewPassword, currentPassword } = dto;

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

  /** Deletes the account with its photo and data, and signs the user out everywhere. 403 for the demo user. */
  async deleteAccount(userId: string): Promise<void> {
    await this.assertNotDemoUser(userId);
    // First: if it fails, the account still exists and the user can try again.
    await this.avatarsDisk.delete(userId);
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
