import { Module } from '@nestjs/common';
import { CatalogFoodsRepository } from './catalog-foods.repository';
import { FoodsController } from './foods.controller';
import { FoodsService } from './foods.service';

@Module({
  controllers: [FoodsController],
  providers: [FoodsService, CatalogFoodsRepository],
  // Sign-up checks avoided foods, and meal plan generation reads the allowed foods, through
  // the service; the repository stays private.
  exports: [FoodsService],
})
export class FoodsModule {}
