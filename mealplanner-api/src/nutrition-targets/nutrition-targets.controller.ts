import { Controller } from '@nestjs/common';
import { NutritionTargetsService } from './nutrition-targets.service';

@Controller('nutrition-targets')
export class NutritionTargetsController {
  constructor(
    private readonly nutritionTargetsService: NutritionTargetsService,
  ) {}
}
