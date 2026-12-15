import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

/**
 * The app's single Redis connection, injectable anywhere through RedisModule.
 * Connects as soon as it's created; ioredis reconnects by itself if the server drops.
 */
@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor(config: ConfigService) {
    super(config.getOrThrow<string>('REDIS_URL'));
  }

  // quit() waits for pending commands, then closes the connection.
  async onModuleDestroy(): Promise<void> {
    await this.quit();
  }
}
