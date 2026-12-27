import {
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { Prisma, type MealFeedback } from '../../../generated/prisma/client';
import type { MealPlanEntity } from '../meal-plans.repository';
import { PlannedMealsRepository } from '../planned-meals/planned-meals.repository';
import { MealFeedbackRepository } from './meal-feedback.repository';
import { MealFeedbackService } from './meal-feedback.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const MEAL_PLAN_ID = '00000000-0000-4000-8000-000000000201';
const MEAL_ID = '00000000-0000-4000-8000-000000000401';

const likeRequest = {
  userId: USER_ID,
  mealPlanId: MEAL_PLAN_ID,
  mealId: MEAL_ID,
  rating: 'LIKE' as const,
};

const tunaPastaLike: MealFeedback = {
  id: '00000000-0000-4000-8000-000000000501',
  userId: USER_ID,
  mealName: 'Tuna pasta',
  rating: 'LIKE',
  updatedAt: new Date('2026-12-24T00:00:00.000Z'),
};

const lunch = {
  mealPlanId: MEAL_PLAN_ID,
  mealTime: 'LUNCH' as const,
  isConsumed: false,
  items: [],
};

const storedMealPlan: MealPlanEntity = {
  id: MEAL_PLAN_ID,
  userId: USER_ID,
  weekStartDate: '2026-12-20',
  savedAt: null,
  goalType: 'MAINTAIN',
  targetKcal: 2400,
  proteinG: 150,
  carbsG: 250,
  fatG: 89,
  weeklyBudget: new Prisma.Decimal('350'),
  mealsPerDay: 3,
  includeSnack: false,
  dietType: 'OMNIVORE',
  varietyStyle: 'MEAL_PREP',
  plannedMeals: [
    { ...lunch, id: MEAL_ID, dayIndex: 0, name: 'Tuna pasta' },
    {
      ...lunch,
      id: '00000000-0000-4000-8000-000000000402',
      dayIndex: 1,
      name: 'Lentil soup',
    },
    {
      ...lunch,
      id: '00000000-0000-4000-8000-000000000403',
      dayIndex: 2,
      name: null,
    },
  ],
  createdAt: new Date('2026-12-19T00:00:00.000Z'),
  updatedAt: new Date('2026-12-19T00:00:00.000Z'),
};

describe('MealFeedbackService', () => {
  let service: MealFeedbackService;
  let mockPlannedMealsRepository: Mocked<
    Pick<PlannedMealsRepository, 'findMealNameForUser'>
  >;
  let mockMealFeedbackRepository: Mocked<
    Pick<
      MealFeedbackRepository,
      'upsert' | 'findByMealNames' | 'findRecentMealNames'
    >
  >;

  beforeEach(async () => {
    mockPlannedMealsRepository = {
      findMealNameForUser:
        vi.fn<PlannedMealsRepository['findMealNameForUser']>(),
    };
    mockMealFeedbackRepository = {
      upsert: vi.fn<MealFeedbackRepository['upsert']>(),
      findByMealNames: vi.fn<MealFeedbackRepository['findByMealNames']>(),
      findRecentMealNames:
        vi.fn<MealFeedbackRepository['findRecentMealNames']>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MealFeedbackService,
        {
          provide: PlannedMealsRepository,
          useValue: mockPlannedMealsRepository,
        },
        {
          provide: MealFeedbackRepository,
          useValue: mockMealFeedbackRepository,
        },
      ],
    }).compile();

    service = module.get<MealFeedbackService>(MealFeedbackService);
  });

  describe('rateMeal', () => {
    it("should save the rating under the meal's name when the meal is in the user's plan", async () => {
      mockPlannedMealsRepository.findMealNameForUser.mockResolvedValue({
        name: 'Tuna pasta',
      });

      await service.rateMeal(likeRequest);

      expect(mockMealFeedbackRepository.upsert).toHaveBeenCalledWith({
        userId: USER_ID,
        mealName: 'Tuna pasta',
        rating: 'LIKE',
      });
    });

    it("should throw NotFoundException and save nothing when the meal is not in the user's plan", async () => {
      mockPlannedMealsRepository.findMealNameForUser.mockResolvedValue(null);

      await expect(service.rateMeal(likeRequest)).rejects.toThrow(
        NotFoundException,
      );

      expect(
        mockPlannedMealsRepository.findMealNameForUser,
      ).toHaveBeenCalledWith(MEAL_ID, MEAL_PLAN_ID, USER_ID);
      expect(mockMealFeedbackRepository.upsert).not.toHaveBeenCalled();
    });

    it('should throw UnprocessableEntityException and save nothing when the meal has no name', async () => {
      mockPlannedMealsRepository.findMealNameForUser.mockResolvedValue({
        name: null,
      });

      await expect(service.rateMeal(likeRequest)).rejects.toThrow(
        UnprocessableEntityException,
      );

      expect(mockMealFeedbackRepository.upsert).not.toHaveBeenCalled();
    });
  });

  describe('getLikedAndDislikedMeals', () => {
    it('should return the recent likes and dislikes when the user rated meals', async () => {
      mockMealFeedbackRepository.findRecentMealNames.mockImplementation(
        (_userId, rating) =>
          Promise.resolve(rating === 'LIKE' ? ['Tuna pasta'] : ['Lentil soup']),
      );

      const likedAndDislikedMeals =
        await service.getLikedAndDislikedMeals(USER_ID);

      expect(likedAndDislikedMeals).toEqual({
        likedMealNames: ['Tuna pasta'],
        dislikedMealNames: ['Lentil soup'],
      });
    });
  });

  describe('getRatingsForPlan', () => {
    it('should return each rating by meal name when the plan has rated meals', async () => {
      mockMealFeedbackRepository.findByMealNames.mockResolvedValue([
        tunaPastaLike,
      ]);

      const ratings = await service.getRatingsForPlan(storedMealPlan);

      expect(mockMealFeedbackRepository.findByMealNames).toHaveBeenCalledWith(
        USER_ID,
        ['Tuna pasta', 'Lentil soup'],
      );
      expect(ratings).toEqual(new Map([['Tuna pasta', 'LIKE']]));
    });
  });
});
