import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { Prisma } from '../../generated/prisma/client';
import { MealFeedbackService } from './meal-feedback/meal-feedback.service';
import {
  MealPlansRepository,
  type MealPlanEntity,
} from './meal-plans.repository';
import { MealPlansService } from './meal-plans.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const MEAL_PLAN_ID = '00000000-0000-4000-8000-000000000201';
// 2026-12-20 is a Sunday.
const WEEK_START_DATE = '2026-12-20';

const storedMealPlan: MealPlanEntity = {
  id: MEAL_PLAN_ID,
  userId: USER_ID,
  weekStartDate: WEEK_START_DATE,
  savedAt: null,
  goalType: 'LOSE_FAT',
  targetKcal: 2100,
  proteinG: 150,
  carbsG: 220,
  fatG: 70,
  weeklyBudget: new Prisma.Decimal('350'),
  mealsPerDay: 3,
  includeSnack: true,
  dietType: 'OMNIVORE',
  varietyStyle: 'VARIETY',
  plannedMeals: [],
  createdAt: new Date('2026-12-19T00:00:00.000Z'),
  updatedAt: new Date('2026-12-19T00:00:00.000Z'),
};

describe('MealPlansService', () => {
  let service: MealPlansService;
  let mealPlansRepository: Mocked<
    Pick<
      MealPlansRepository,
      'findByWeekForUser' | 'findNewestForUser' | 'create'
    >
  >;
  let mealFeedbackService: Mocked<
    Pick<MealFeedbackService, 'getRatingsForPlan'>
  >;

  beforeEach(async () => {
    mealPlansRepository = {
      findByWeekForUser: vi.fn<MealPlansRepository['findByWeekForUser']>(),
      findNewestForUser: vi.fn<MealPlansRepository['findNewestForUser']>(),
      create: vi.fn<MealPlansRepository['create']>(),
    };
    mealFeedbackService = {
      getRatingsForPlan: vi.fn<MealFeedbackService['getRatingsForPlan']>(),
    };
    mealFeedbackService.getRatingsForPlan.mockResolvedValue(new Map());

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MealPlansService,
        { provide: MealPlansRepository, useValue: mealPlansRepository },
        { provide: MealFeedbackService, useValue: mealFeedbackService },
      ],
    }).compile();

    service = module.get<MealPlansService>(MealPlansService);
  });

  describe('copyNewestPlanToEmptyWeek', () => {
    const NEXT_WEEK_START_DATE = '2026-12-27';

    it('should create the newest plan again for the week, uneaten and without its old ids, when the week is empty', async () => {
      const chicken = {
        catalogFoodId: '00000000-0000-4000-8000-000000000301',
        name: 'Chicken breast',
        category: 'PROTEIN' as const,
        measuredPer: 'PER_100G' as const,
        kcal: 165,
        proteinG: 31,
        carbsG: 0,
        fatG: 3.6,
        price: new Prisma.Decimal('40'),
        priceQuantity: 1000,
        quantity: 200,
      };
      const lunch = {
        dayIndex: 2,
        mealTime: 'LUNCH' as const,
        name: 'Chicken bowl',
      };
      const plannedMealId = '00000000-0000-4000-8000-000000000401';
      mealPlansRepository.findByWeekForUser.mockResolvedValue(null);
      mealPlansRepository.findNewestForUser.mockResolvedValue({
        ...storedMealPlan,
        plannedMeals: [
          {
            ...lunch,
            id: plannedMealId,
            mealPlanId: MEAL_PLAN_ID,
            isConsumed: true,
            items: [
              {
                ...chicken,
                id: '00000000-0000-4000-8000-000000000501',
                plannedMealId,
              },
            ],
          },
        ],
      });

      await service.copyNewestPlanToEmptyWeek(USER_ID, NEXT_WEEK_START_DATE);

      expect(mealPlansRepository.create).toHaveBeenCalledWith({
        userId: USER_ID,
        weekStartDate: NEXT_WEEK_START_DATE,
        goalType: storedMealPlan.goalType,
        targetKcal: storedMealPlan.targetKcal,
        proteinG: storedMealPlan.proteinG,
        carbsG: storedMealPlan.carbsG,
        fatG: storedMealPlan.fatG,
        weeklyBudget: storedMealPlan.weeklyBudget,
        mealsPerDay: storedMealPlan.mealsPerDay,
        includeSnack: storedMealPlan.includeSnack,
        dietType: storedMealPlan.dietType,
        varietyStyle: storedMealPlan.varietyStyle,
        plannedMeals: [{ ...lunch, items: [chicken] }],
      });
    });

    it('should create nothing when the week already has a plan', async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(storedMealPlan);
      mealPlansRepository.findNewestForUser.mockResolvedValue(storedMealPlan);

      await service.copyNewestPlanToEmptyWeek(USER_ID, WEEK_START_DATE);

      expect(mealPlansRepository.create).not.toHaveBeenCalled();
    });

    it('should create nothing when the user has no plan to copy', async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(null);
      mealPlansRepository.findNewestForUser.mockResolvedValue(null);

      await service.copyNewestPlanToEmptyWeek(USER_ID, NEXT_WEEK_START_DATE);

      expect(mealPlansRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('getByWeek', () => {
    it("should return the user's plan with its seven days from Sunday to Saturday when the week has a plan", async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(storedMealPlan);

      const { mealPlan } = await service.getByWeek(USER_ID, WEEK_START_DATE);

      expect(mealPlan?.id).toBe(MEAL_PLAN_ID);
      expect(mealPlan?.weekStartDate).toBe(WEEK_START_DATE);
      expect(mealPlan?.days.map((day) => day.date)).toEqual([
        '2026-12-20',
        '2026-12-21',
        '2026-12-22',
        '2026-12-23',
        '2026-12-24',
        '2026-12-25',
        '2026-12-26',
      ]);
    });

    it('should return the rating on every day with the dish, and NEUTRAL when the meal is not rated', async () => {
      const lunch = {
        mealPlanId: MEAL_PLAN_ID,
        mealTime: 'LUNCH' as const,
        isConsumed: false,
        items: [],
      };
      mealPlansRepository.findByWeekForUser.mockResolvedValue({
        ...storedMealPlan,
        plannedMeals: [
          {
            ...lunch,
            id: '00000000-0000-4000-8000-000000000401',
            dayIndex: 0,
            name: 'Tuna pasta',
          },
          {
            ...lunch,
            id: '00000000-0000-4000-8000-000000000402',
            dayIndex: 1,
            name: 'Tuna pasta',
          },
          {
            ...lunch,
            id: '00000000-0000-4000-8000-000000000403',
            dayIndex: 2,
            name: 'Lentil soup',
          },
          {
            ...lunch,
            id: '00000000-0000-4000-8000-000000000404',
            dayIndex: 3,
            name: null,
          },
        ],
      });
      mealFeedbackService.getRatingsForPlan.mockResolvedValue(
        new Map([['Tuna pasta', 'LIKE']]),
      );

      const { mealPlan } = await service.getByWeek(USER_ID, WEEK_START_DATE);

      const ratings = mealPlan?.days.flatMap((day) =>
        day.meals.map((meal) => meal.rating),
      );
      expect(ratings).toEqual(['LIKE', 'LIKE', 'NEUTRAL', 'NEUTRAL']);
    });

    it('should return a null plan, not an error, when the user has no plan for that week', async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(null);

      await expect(
        service.getByWeek(USER_ID, WEEK_START_DATE),
      ).resolves.toEqual({ mealPlan: null });
    });

    it("should look up the signed-in user's plan when given the week's Sunday", async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(null);

      await service.getByWeek(USER_ID, WEEK_START_DATE);

      expect(mealPlansRepository.findByWeekForUser).toHaveBeenCalledWith(
        USER_ID,
        WEEK_START_DATE,
      );
    });
  });
});
