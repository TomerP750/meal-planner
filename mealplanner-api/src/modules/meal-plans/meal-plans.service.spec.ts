import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../../generated/prisma/client';
import type { MealPlanWithMeals } from './dto/meal-plans.dto';
import { MealPlansRepository } from './meal-plans.repository';
import { MealPlansService } from './meal-plans.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const MEAL_PLAN_ID = '00000000-0000-4000-8000-000000000201';
// 2026-12-20 is a Sunday.
const WEEK_START_DATE = '2026-12-20';

const storedMealPlan: MealPlanWithMeals = {
  id: MEAL_PLAN_ID,
  userId: USER_ID,
  weekStartDate: new Date('2026-12-20T00:00:00.000Z'),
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
  let mealPlansRepository: jest.Mocked<Pick<MealPlansRepository, 'findByWeekForUser'>>;

  beforeEach(async () => {
    mealPlansRepository = {
      findByWeekForUser: jest.fn<MealPlansRepository['findByWeekForUser']>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [MealPlansService, { provide: MealPlansRepository, useValue: mealPlansRepository }],
    }).compile();

    service = module.get<MealPlansService>(MealPlansService);
  });

  describe('getByWeek', () => {
    it("returns the user's plan for the week with its seven days from Sunday to Saturday", async () => {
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

    it('returns a null plan, not an error, when the user has no plan for that week', async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(null);

      await expect(service.getByWeek(USER_ID, WEEK_START_DATE)).resolves.toEqual({ mealPlan: null });
    });

    it("looks up the signed-in user's plan by the week's Sunday at midnight UTC", async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(null);

      await service.getByWeek(USER_ID, WEEK_START_DATE);

      expect(mealPlansRepository.findByWeekForUser).toHaveBeenCalledWith(
        USER_ID,
        new Date('2026-12-20T00:00:00.000Z'),
      );
    });
  });
});
