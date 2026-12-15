import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import {
  catalogFoodsQuerySchema,
  type CatalogFoodResponse,
  type CatalogFoodsQueryDto,
} from './foods.schemas';
import { FoodsService } from './foods.service';

@Controller('api/planner/foods')
export class FoodsController {
  constructor(private readonly foodsService: FoodsService) {}

  // Public: onboarding step 5 shows the catalog before the account exists.
  @Public()
  @Get('catalog')
  listCatalog(
    @Query({ schema: catalogFoodsQuerySchema }) query: CatalogFoodsQueryDto,
  ): Promise<CatalogFoodResponse[]> {
    return this.foodsService.listCatalog(query);
  }
}
