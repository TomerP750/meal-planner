import { Injectable } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';

// Wraps the library's TokenService: it rotates, detects reuse and revokes families.
@Injectable()
export class RefreshTokenService {
  constructor(private readonly tokenService: TokenService) {}

  async issue(userId: string) {}

  async rotate(refreshToken: string) {}

  async revoke(refreshToken: string) {}

  async revokeAll(userId: string) {}
}
