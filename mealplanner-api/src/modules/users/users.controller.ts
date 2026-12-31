import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { minutes, Throttle } from '@nestjs/throttler';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import { AVATAR_MAX_BYTES, type UserDto } from '@mealplanner/shared';
import {
  changePasswordSchema,
  updateAccountSchema,
  type ChangePasswordDto,
  type UpdateAccountDto,
} from './users.schemas';
import { UsersService } from './users.service';

type UploadedAvatar = { buffer: Buffer };

@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUserId() userId: string): Promise<UserDto> {
    return this.usersService.getById(userId);
  }

  @Patch('me')
  updateMe(
    @CurrentUserId() userId: string,
    @Body({ schema: updateAccountSchema }) body: UpdateAccountDto,
  ): Promise<UserDto> {
    return this.usersService.updateAccount(userId, body);
  }

  @Post('me/avatar')
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: { fileSize: AVATAR_MAX_BYTES, files: 1 },
    }),
  )
  uploadMyAvatar(
    @CurrentUserId() userId: string,
    @UploadedFile() avatar: UploadedAvatar | undefined,
  ): Promise<UserDto> {
    if (!avatar) {
      throw new BadRequestException('Attach the image as the "avatar" field');
    }
    return this.usersService.uploadAvatar(userId, avatar.buffer);
  }

  // Like sign-in: limits guessing the current password with a stolen session.
  @Throttle({ default: { limit: 5, ttl: minutes(15) } })
  @Post('me/password')
  @HttpCode(204)
  changeMyPassword(
    @CurrentUserId() userId: string,
    @Body({ schema: changePasswordSchema }) body: ChangePasswordDto,
  ): Promise<void> {
    return this.usersService.changePassword(userId, body);
  }

  // The refresh cookie is not cleared here: its sessions are revoked, so the next
  // refresh fails and AuthController.refresh clears it.
  @Delete('me')
  @HttpCode(204)
  deleteMe(@CurrentUserId() userId: string): Promise<void> {
    return this.usersService.deleteAccount(userId);
  }
}
