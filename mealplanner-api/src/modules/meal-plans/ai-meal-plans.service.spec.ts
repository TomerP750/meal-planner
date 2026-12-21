import { AiModule } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import { ConflictException, NotFoundException, NotImplementedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { Prisma, type CatalogFood } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import type { PlannerSettingsWithAvoidedFoods } from '../planner-settings/dto/planner-settings.dto';
import { PlannerSettingsService } from '../planner-settings/planner-settings.service';
import { AiMealPlansService } from './ai-meal-plans.service';
import type { MealPlanWithMeals } from './dto/meal-plans.dto';
import type { GeneratedMealTemplates } from './generation/meal-plan-llm.schemas';
import { SYSTEM_PROMPT } from './generation/meal-plan.prompts';
import { MealPlansRepository } from './meal-plans.repository';

const USER_ID = '00000000-0000-4000-8000-000000000001';
// 2026-12-20 is a Sunday.
const WEEK_START_DATE = '2026-12-20';
const CHICKEN_ID = '00000000-0000-4000-8000-000000000301';
const RICE_ID = '00000000-0000-4000-8000-000000000302';
const EGGS_ID = '00000000-0000-4000-8000-000000000303';
const OATS_ID = '00000000-0000-4000-8000-000000000304';
const PLANNED_MEAL_ID = '00000000-0000-4000-8000-000000000401';

// 3 meals a day, no snack, MEAL_PREP: the LLM is asked for 2 meals for each of
// BREAKFAST, LUNCH and DINNER.
const storedPlannerSettings: PlannerSettingsWithAvoidedFoods = {
  id: '00000000-0000-4000-8000-000000000010',
  userId: USER_ID,
  goalType: 'MAINTAIN',
  targetKcal: 2400,
  proteinG: 150,
  carbsG: 250,
  fatG: 89,
  mealsPerDay: 3,
  includeSnack: false,
  dietType: 'OMNIVORE',
  varietyStyle: 'MEAL_PREP',
  avoidedAllergens: [],
  avoidedCatalogFoods: [],
  weeklyBudget: new Prisma.Decimal('350'),
  isAutoGenerateEnabled: false,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const chicken: CatalogFood = {
  id: CHICKEN_ID,
  name: 'Chicken breast',
  category: 'PROTEIN',
  measuredPer: 'PER_100G',
  kcal: 165,
  proteinG: 31,
  carbsG: 0,
  fatG: 3.6,
  slots: ['LUNCH', 'DINNER'],
  dietTypes: ['OMNIVORE'],
  allergens: [],
  estimatedPrice: new Prisma.Decimal('40.00'),
  estimatedPriceQuantity: 1000,
  portionStep: 25,
  minPortion: 100,
  maxPortion: 300,
};

const rice: CatalogFood = {
  id: RICE_ID,
  name: 'White rice (dry)',
  category: 'CARBOHYDRATE',
  measuredPer: 'PER_100G',
  kcal: 360,
  proteinG: 7,
  carbsG: 79,
  fatG: 0.6,
  slots: ['LUNCH', 'DINNER'],
  dietTypes: ['OMNIVORE', 'VEGETARIAN', 'VEGAN'],
  allergens: [],
  estimatedPrice: new Prisma.Decimal('9.00'),
  estimatedPriceQuantity: 1000,
  portionStep: 20,
  minPortion: 40,
  maxPortion: 150,
};

const eggs: CatalogFood = {
  id: EGGS_ID,
  name: 'Eggs',
  category: 'PROTEIN',
  measuredPer: 'PER_UNIT',
  kcal: 72,
  proteinG: 6.3,
  carbsG: 0.4,
  fatG: 4.8,
  slots: ['BREAKFAST', 'MID_MORNING', 'LUNCH', 'AFTERNOON', 'DINNER', 'EVENING', 'SNACK'],
  dietTypes: ['OMNIVORE', 'VEGETARIAN'],
  allergens: ['EGGS'],
  estimatedPrice: new Prisma.Decimal('14.00'),
  estimatedPriceQuantity: 12,
  portionStep: 1,
  minPortion: 1,
  maxPortion: 4,
};

const oats: CatalogFood = {
  id: OATS_ID,
  name: 'Oats',
  category: 'CARBOHYDRATE',
  measuredPer: 'PER_100G',
  kcal: 389,
  proteinG: 16.9,
  carbsG: 66,
  fatG: 6.9,
  slots: ['BREAKFAST', 'MID_MORNING'],
  dietTypes: ['OMNIVORE', 'VEGETARIAN', 'VEGAN'],
  allergens: ['GLUTEN'],
  estimatedPrice: new Prisma.Decimal('12.00'),
  estimatedPriceQuantity: 1000,
  portionStep: 10,
  minPortion: 30,
  maxPortion: 100,
};

const allowedFoods: CatalogFood[] = [chicken, rice, eggs, oats];

const existingMealPlan: MealPlanWithMeals = {
  id: '00000000-0000-4000-8000-000000000201',
  userId: USER_ID,
  weekStartDate: new Date('2026-12-20T00:00:00.000Z'),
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
  plannedMeals: [],
  createdAt: new Date('2026-12-19T00:00:00.000Z'),
  updatedAt: new Date('2026-12-19T00:00:00.000Z'),
};

// A valid answer for the settings above: 2 meals for each of the 3 slots, offered foods only.
const validMealTemplates: GeneratedMealTemplates = {
  meals: [
    {
      slot: 'BREAKFAST',
      name: 'Oatmeal with eggs',
      items: [
        { foodId: OATS_ID, quantity: 60 },
        { foodId: EGGS_ID, quantity: 2 },
      ],
    },
    {
      slot: 'BREAKFAST',
      name: 'Egg and oat pancakes',
      items: [
        { foodId: EGGS_ID, quantity: 3 },
        { foodId: OATS_ID, quantity: 40 },
      ],
    },
    {
      slot: 'LUNCH',
      name: 'Chicken rice bowl',
      items: [
        { foodId: CHICKEN_ID, quantity: 150 },
        { foodId: RICE_ID, quantity: 80 },
      ],
    },
    {
      slot: 'LUNCH',
      name: 'Egg fried rice',
      items: [
        { foodId: RICE_ID, quantity: 80 },
        { foodId: EGGS_ID, quantity: 2 },
      ],
    },
    {
      slot: 'DINNER',
      name: 'Grilled chicken with rice',
      items: [
        { foodId: CHICKEN_ID, quantity: 200 },
        { foodId: RICE_ID, quantity: 60 },
      ],
    },
    {
      slot: 'DINNER',
      name: 'Chicken and egg rice plate',
      items: [
        { foodId: CHICKEN_ID, quantity: 125 },
        { foodId: EGGS_ID, quantity: 1 },
        { foodId: RICE_ID, quantity: 60 },
      ],
    },
  ],
};

describe('AiMealPlansService', () => {
  let service: AiMealPlansService;
  // The LLM: answers with what each test queues (fakeModel.reply(...)) and records the calls.
  let fakeModel: FakeModel;
  let mealPlansRepository: Mocked<
    Pick<MealPlansRepository, 'findByWeekForUser' | 'findByIdForUser' | 'findMealIsConsumedForUser'>
  >;
  let plannerSettingsService: Mocked<Pick<PlannerSettingsService, 'findForPlanning'>>;
  let foodsService: Mocked<Pick<FoodsService, 'listAllowedForPlanning'>>;

  beforeEach(async () => {
    fakeModel = new FakeModel();
    mealPlansRepository = {
      findByWeekForUser: vi.fn<MealPlansRepository['findByWeekForUser']>(),
      findByIdForUser: vi.fn<MealPlansRepository['findByIdForUser']>(),
      findMealIsConsumedForUser: vi.fn<MealPlansRepository['findMealIsConsumedForUser']>(),
    };
    plannerSettingsService = {
      findForPlanning: vi.fn<PlannerSettingsService['findForPlanning']>(),
    };
    foodsService = {
      listAllowedForPlanning: vi.fn<FoodsService['listAllowedForPlanning']>(),
    };

    // By default: the week has no plan yet, and the user's settings and foods load.
    mealPlansRepository.findByWeekForUser.mockResolvedValue(null);
    plannerSettingsService.findForPlanning.mockResolvedValue(storedPlannerSettings);
    foodsService.listAllowedForPlanning.mockResolvedValue(allowedFoods);

    const module: TestingModule = await Test.createTestingModule({
      // The real AiService on the fake model, so generateObject() validates answers with
      // the real schema. One attempt per call: a failure is not retried in tests.
      imports: [AiModule.forRoot({ models: { default: fakeModel }, defaults: { retry: { attempts: 1 } } })],
      providers: [
        AiMealPlansService,
        { provide: MealPlansRepository, useValue: mealPlansRepository },
        { provide: PlannerSettingsService, useValue: plannerSettingsService },
        { provide: FoodsService, useValue: foodsService },
      ],
    }).compile();

    service = module.get<AiMealPlansService>(AiMealPlansService);
  });

  describe('generate', () => {
    it("should ask the LLM once with the system prompt and the user's allowed foods when the week has no plan", async () => {
      fakeModel.reply({ object: validMealTemplates });

      // Generation stops after the LLM call until portion fitting, layout and saving are
      // built; then this expects the saved plan instead.
      await expect(service.generate(USER_ID, WEEK_START_DATE)).rejects.toThrow(NotImplementedException);

      expect(fakeModel.calls).toHaveLength(1);
      expect(fakeModel.lastCall?.instructions).toBe(SYSTEM_PROMPT);
      expect(fakeModel.lastCall?.lastUserMessage).toContain(CHICKEN_ID);
      expect(fakeModel.lastCall?.lastUserMessage).toContain(RICE_ID);
    });

    it('should throw ConflictException without calling the LLM when the week already has a plan', async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(existingMealPlan);

      await expect(service.generate(USER_ID, WEEK_START_DATE)).rejects.toThrow(ConflictException);

      expect(fakeModel.calls).toHaveLength(0);
    });
  });

  describe('swapMeal', () => {
    const plannedMealRef = { userId: USER_ID, mealPlanId: existingMealPlan.id, mealId: PLANNED_MEAL_ID };

    it("should throw NotFoundException without calling the LLM when the meal is not in the user's plan", async () => {
      mealPlansRepository.findMealIsConsumedForUser.mockResolvedValue(null);

      await expect(service.swapMeal(plannedMealRef)).rejects.toThrow(NotFoundException);

      expect(mealPlansRepository.findMealIsConsumedForUser).toHaveBeenCalledWith(
        PLANNED_MEAL_ID,
        existingMealPlan.id,
        USER_ID,
      );
      expect(fakeModel.calls).toHaveLength(0);
    });

    it('should pass the checks when the meal is not eaten yet (swapping itself is not built)', async () => {
      mealPlansRepository.findMealIsConsumedForUser.mockResolvedValue({ isConsumed: false });

      // Not a 404 or 409: the request reaches the swap, which answers 501 until it is
      // built. Then this becomes the happy path: one LLM meal for that slot, the updated plan.
      await expect(service.swapMeal(plannedMealRef)).rejects.toThrow(NotImplementedException);
    });

    it('should throw ConflictException without calling the LLM when the meal is already eaten', async () => {
      mealPlansRepository.findMealIsConsumedForUser.mockResolvedValue({ isConsumed: true });

      await expect(service.swapMeal(plannedMealRef)).rejects.toThrow(ConflictException);

      expect(fakeModel.calls).toHaveLength(0);
    });
  });
});
