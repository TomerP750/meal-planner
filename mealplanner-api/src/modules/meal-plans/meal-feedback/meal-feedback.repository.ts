import { Injectable } from '@nestjs/common';
import type { MealFeedback } from '../../../generated/prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

type NewMealFeedback = Pick<MealFeedback, 'userId' | 'mealName' | 'rating'>;

@Injectable()
export class MealFeedbackRepository {
  constructor(private readonly prisma: PrismaService) {}

  async upsert({ userId, mealName, rating }: NewMealFeedback): Promise<void> {
    await this.prisma.mealFeedback.upsert({
      where: { userId_mealName: { userId, mealName } },
      create: { userId, mealName, rating },
      update: { rating },
    });
  }
}
