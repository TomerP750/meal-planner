import { Module } from '@nestjs/common';
import { CatalogFoodsRepository } from './catalog-foods.repository';
import { FoodsController } from './foods.controller';
import { FoodsService } from './foods.service';

@Module({
  controllers: [FoodsController],
  providers: [FoodsService, CatalogFoodsRepository],
  // Sign-up checks that avoided catalog foods exist before linking them.
  exports: [CatalogFoodsRepository],
})
export class FoodsModule {}
