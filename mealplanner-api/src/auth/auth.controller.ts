import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { minutes, Throttle } from '@nestjs/throttler';
import { signInSchema, signUpSchema, type SignInDto, type SignUpDto } from './auth.schemas';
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
  signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    return this.authService.signIn(body);
  }

  @Public()
  @Post('sign-up')
  signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
    return this.authService.signUp(body);
  }

  @Public()
  @Post('reset-password')
  resetPassword() {
    return this.authService.resetPassword();
  }
}
