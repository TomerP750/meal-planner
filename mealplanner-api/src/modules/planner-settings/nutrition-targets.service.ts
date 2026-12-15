import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MACROS_MISMATCH_MESSAGE, macrosMatchKcal } from '@mealplanner/shared';
import type { NutritionTargets } from '../../generated/prisma/client';
import type { NutritionTargetsDto, UpdateNutritionTargetsDto } from './planner-settings.schemas';
import { NutritionTargetsRepository } from './nutrition-targets.repository';

// Nutrition targets are created at sign-up (UsersRepository.create), one per user, so there is no create here.
@Injectable()
export class NutritionTargetsService {
  constructor(private readonly nutritionTargetsRepository: NutritionTargetsRepository) {}

  async getByUserId(userId: string): Promise<NutritionTargetsDto> {
    const nutritionTargets = await this.findByUserIdOrThrow(userId);
    return toNutritionTargetsDto(nutritionTargets);
  }

  /**
   * Updates only the fields sent and returns the full targets. The targets after
   * the change must still add up (kcal ≈ 4P + 4C + 9F within 10%, PRD FR-2);
   * user values are never adjusted to make them fit.
   * @throws NotFoundException when the user has no targets.
   * @throws BadRequestException when the merged macros do not match the calories.
   */
  async update(userId: string, changes: UpdateNutritionTargetsDto): Promise<NutritionTargetsDto> {
    const storedTargets = await this.findByUserIdOrThrow(userId);
    assertMacrosMatchKcal({ ...toNutritionTargetsDto(storedTargets), ...changes });
    const updatedTargets = await this.nutritionTargetsRepository.updateByUserId(userId, changes);
    return toNutritionTargetsDto(updatedTargets);
  }

  private async findByUserIdOrThrow(userId: string): Promise<NutritionTargets> {
    const nutritionTargets = await this.nutritionTargetsRepository.findByUserId(userId);
    if (!nutritionTargets) {
      throw new NotFoundException('Nutrition targets not found');
    }
    return nutritionTargets;
  }
}

function assertMacrosMatchKcal({ targetKcal, proteinG, carbsG, fatG }: NutritionTargetsDto): void {
  if (!macrosMatchKcal(targetKcal, proteinG, carbsG, fatG)) {
    throw new BadRequestException(MACROS_MISMATCH_MESSAGE);
  }
}

function toNutritionTargetsDto({
  goalType,
  targetKcal,
  proteinG,
  carbsG,
  fatG,
}: NutritionTargets): NutritionTargetsDto {
  return { goalType, targetKcal, proteinG, carbsG, fatG };
}
