import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import {
  updateNutritionTargetsSchema,
  type NutritionTargetsDto,
  type UpdateNutritionTargetsDto,
} from './planner-settings.schemas';
import { NutritionTargetsService } from './nutrition-targets.service';

// One targets row per user, so routes take no id: the user comes from the session.
@Controller('api/planner/targets')
export class NutritionTargetsController {
  constructor(private readonly nutritionTargetsService: NutritionTargetsService) {}

  @Get()
  getMine(@CurrentUserId() userId: string): Promise<NutritionTargetsDto> {
    return this.nutritionTargetsService.getByUserId(userId);
  }

  @Patch()
  updateMine(
    @CurrentUserId() userId: string,
    @Body({ schema: updateNutritionTargetsSchema }) body: UpdateNutritionTargetsDto,
  ): Promise<NutritionTargetsDto> {
    return this.nutritionTargetsService.update(userId, body);
  }
}
