import { Module } from '@nestjs/common';
import { FoodsRepository } from './foods.repository';
import { FoodsController } from './foods.controller';
import { FoodsService } from './foods.service';

@Module({
  controllers: [FoodsController],
  providers: [FoodsService, FoodsRepository],
  // Sign-up checks avoided foods, and meal plan generation reads the allowed foods, through
  // the service; the repository stays private.
  exports: [FoodsService],
})
export class FoodsModule {}
