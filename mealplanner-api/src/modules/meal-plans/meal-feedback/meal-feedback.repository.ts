import { Injectable } from '@nestjs/common';
import type {
  MealFeedback,
  MealRating,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

type CreateMealFeedbackData = Pick<
  MealFeedback,
  'userId' | 'mealName' | 'rating'
>;

@Injectable()
export class MealFeedbackRepository {
  constructor(private readonly prisma: PrismaService) {}

  async upsert({
    userId,
    mealName,
    rating,
  }: CreateMealFeedbackData): Promise<void> {
    await this.prisma.mealFeedback.upsert({
      where: { userId_mealName: { userId, mealName } },
      create: { userId, mealName, rating },
      update: { rating },
    });
  }

  findByMealNames(
    userId: string,
    mealNames: string[],
  ): Promise<MealFeedback[]> {
    return this.prisma.mealFeedback.findMany({
      where: { userId, mealName: { in: mealNames } },
    });
  }

  /** Names of the meals the user gave this rating, most recently rated first. */
  async findRecentMealNames(
    userId: string,
    rating: MealRating,
    limit: number,
  ): Promise<string[]> {
    const feedback = await this.prisma.mealFeedback.findMany({
      where: { userId, rating },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      select: { mealName: true },
    });
    return feedback.map(({ mealName }) => mealName);
  }
}
