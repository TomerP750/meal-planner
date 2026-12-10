import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { minutes, Throttle } from '@nestjs/throttler';
import { signInSchema, type SignInInput } from './auth.schemas';
import { AuthService } from './auth.service';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({
    default: { limit: 30, ttl: minutes(15) },
    account: { limit: 5, ttl: minutes(15) },
  })
  @Public()
  @Post('sign-in')
  @HttpCode(200)
  signIn(@Body({ schema: signInSchema }) body: SignInInput) {
    return this.authService.signIn(body);
  }

  @Public()
  @Post("/sign-up")
  @HttpCode(200)
  async signUp() {
    
  }
}
