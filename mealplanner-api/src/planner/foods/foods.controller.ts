import { Controller } from '@nestjs/common';
import { FoodsService } from './foods.service';

@Controller('planner/foods')
export class FoodsController {
  constructor(private readonly foodsService: FoodsService) {}
}
