import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { signInSchema, type SignInInput } from './auth.schemas';
import { AuthService } from './auth.service';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Stricter than the global limit, to slow down password guessing.
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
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
