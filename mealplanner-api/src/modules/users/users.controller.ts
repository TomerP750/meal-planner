import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
} from '@nestjs/common';
import { minutes, Throttle } from '@nestjs/throttler';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import type { UserDto } from '@mealplanner/shared';
import {
  changePasswordSchema,
  updateAccountSchema,
  type ChangePasswordDto,
  type UpdateAccountDto,
} from './users.schemas';
import { UsersService } from './users.service';

// Every route is protected by the global authentication guard and acts on the signed-in user:
// the id comes from the access token, never from the client.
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
