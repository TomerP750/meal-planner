import { Controller, Get } from '@nestjs/common';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import type { UserDto } from './dto/user.dto';
import { UsersService } from './users.service';

@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Protected by the global authentication guard: the id comes from the access token, never the client.
  @Get('me')
  getMe(@CurrentUserId() userId: string): Promise<UserDto> {
    return this.usersService.getById(userId);
  }
}
