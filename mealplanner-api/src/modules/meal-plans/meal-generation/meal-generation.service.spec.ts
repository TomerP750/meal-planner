import { AiModule } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mocked,
} from 'vitest';
import {
  Prisma,
  type CatalogFood,
  type PlannedMealItem,
} from '../../../generated/prisma/client';
import { FoodsService } from '../../foods/foods.service';
import type { PlannerSettingsEntity } from '../../planner-settings/planner-settings.repository';
import { PlannerSettingsService } from '../../planner-settings/planner-settings.service';
import { MealGenerationService } from './meal-generation.service';
import type { GeneratedMeal } from './llm/meal-plan-llm.schemas';
import { SYSTEM_PROMPT } from './llm/meal-plan.prompts';
import { MealSwapper } from './meal-swapper';
import { PlanningDataLoader } from './planning-data-loader';
import { WeekGenerator } from './week-generator';
import { toMealItem } from './utils/meal-item.mapper';
import { MealFeedbackService } from '../meal-feedback/meal-feedback.service';
import {
  MealPlansRepository,
  type MealPlanEntity,
} from '../meal-plans.repository';
import { MealPlansService } from '../meal-plans.service';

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
const storedPlannerSettings: PlannerSettingsEntity = {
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
  favoriteCatalogFoods: [],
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
  mealTimes: ['LUNCH', 'DINNER'],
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
  mealTimes: ['LUNCH', 'DINNER'],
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
  mealTimes: [
    'BREAKFAST',
    'MID_MORNING',
    'LUNCH',
    'AFTERNOON',
    'DINNER',
    'EVENING',
    'SNACK',
  ],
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
  mealTimes: ['BREAKFAST', 'MID_MORNING'],
  dietTypes: ['OMNIVORE', 'VEGETARIAN', 'VEGAN'],
  allergens: ['GLUTEN'],
  estimatedPrice: new Prisma.Decimal('12.00'),
  estimatedPriceQuantity: 1000,
  portionStep: 10,
  minPortion: 30,
  maxPortion: 100,
};

const allowedFoods: CatalogFood[] = [chicken, rice, eggs, oats];

const existingMealPlan: MealPlanEntity = {
  id: '00000000-0000-4000-8000-000000000201',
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
  plannedMeals: [],
  createdAt: new Date('2026-12-19T00:00:00.000Z'),
  updatedAt: new Date('2026-12-19T00:00:00.000Z'),
};

function plannedItem(
  plannedMealId: string,
  food: CatalogFood,
  quantity: number,
): PlannedMealItem {
  return {
    id: `${plannedMealId}-${food.id}`,
    plannedMealId,
    ...toMealItem(food, quantity),
  };
}

// A saved plan with three meals, one already eaten.
// Sunday's lunch is 803 kcal.
const savedMealPlanWithMeals: MealPlanEntity = {
  ...existingMealPlan,
  savedAt: new Date('2026-12-19T12:00:00.000Z'),
  plannedMeals: [
    {
      id: '00000000-0000-4000-8000-000000000402',
      mealPlanId: existingMealPlan.id,
      dayIndex: 0,
      mealTime: 'BREAKFAST',
      name: 'Old oatmeal bowl',
      isConsumed: true,
      items: [
        plannedItem('00000000-0000-4000-8000-000000000402', oats, 100),
        plannedItem('00000000-0000-4000-8000-000000000402', eggs, 4),
      ],
    },
    {
      id: '00000000-0000-4000-8000-000000000403',
      mealPlanId: existingMealPlan.id,
      dayIndex: 0,
      mealTime: 'LUNCH',
      name: 'Old chicken wrap',
      isConsumed: false,
      items: [
        plannedItem('00000000-0000-4000-8000-000000000403', chicken, 225),
        plannedItem('00000000-0000-4000-8000-000000000403', rice, 120),
      ],
    },
    {
      id: '00000000-0000-4000-8000-000000000404',
      mealPlanId: existingMealPlan.id,
      dayIndex: 0,
      mealTime: 'DINNER',
      name: 'Old chicken dinner',
      isConsumed: false,
      items: [
        plannedItem('00000000-0000-4000-8000-000000000404', chicken, 300),
        plannedItem('00000000-0000-4000-8000-000000000404', rice, 120),
      ],
    },
  ],
};

// A valid answer for the settings above: 2 meals for each of the 3 mealtimes, offered foods only.
const validMealTemplates: { meals: GeneratedMeal[] } = {
  meals: [
    {
      mealTime: 'BREAKFAST',
      name: 'Oatmeal with eggs',
      items: [
        { foodId: OATS_ID, quantity: 60 },
        { foodId: EGGS_ID, quantity: 2 },
      ],
    },
    {
      mealTime: 'BREAKFAST',
      name: 'Egg and oat pancakes',
      items: [
        { foodId: EGGS_ID, quantity: 3 },
        { foodId: OATS_ID, quantity: 40 },
      ],
    },
    {
      mealTime: 'LUNCH',
      name: 'Chicken rice bowl',
      items: [
        { foodId: CHICKEN_ID, quantity: 150 },
        { foodId: RICE_ID, quantity: 80 },
      ],
    },
    {
      mealTime: 'LUNCH',
      name: 'Egg fried rice',
      items: [
        { foodId: RICE_ID, quantity: 80 },
        { foodId: EGGS_ID, quantity: 2 },
      ],
    },
    {
      mealTime: 'DINNER',
      name: 'Grilled chicken with rice',
      items: [
        { foodId: CHICKEN_ID, quantity: 200 },
        { foodId: RICE_ID, quantity: 60 },
      ],
    },
    {
      mealTime: 'DINNER',
      name: 'Chicken and egg rice plate',
      items: [
        { foodId: CHICKEN_ID, quantity: 125 },
        { foodId: EGGS_ID, quantity: 1 },
        { foodId: RICE_ID, quantity: 60 },
      ],
    },
  ],
};

// A week of rice and oats only, far under a 100 ILS budget.
const cheapMealTemplates: { meals: GeneratedMeal[] } = {
  meals: [
    {
      mealTime: 'BREAKFAST',
      name: 'Plain oatmeal',
      items: [{ foodId: OATS_ID, quantity: 80 }],
    },
    {
      mealTime: 'BREAKFAST',
      name: 'Oat porridge',
      items: [{ foodId: OATS_ID, quantity: 90 }],
    },
    {
      mealTime: 'LUNCH',
      name: 'Plain rice',
      items: [{ foodId: RICE_ID, quantity: 150 }],
    },
    {
      mealTime: 'LUNCH',
      name: 'Steamed rice',
      items: [{ foodId: RICE_ID, quantity: 140 }],
    },
    {
      mealTime: 'DINNER',
      name: 'Rice bowl',
      items: [{ foodId: RICE_ID, quantity: 150 }],
    },
    {
      mealTime: 'DINNER',
      name: 'Boiled rice',
      items: [{ foodId: RICE_ID, quantity: 140 }],
    },
  ],
};

describe('MealGenerationService', () => {
  let service: MealGenerationService;
  // The LLM: answers with what each test queues (fakeModel.reply(...)) and records the calls.
  let fakeModel: FakeModel;
  let mealPlansRepository: Mocked<
    Pick<
      MealPlansRepository,
      | 'findByWeekForUser'
      | 'findByIdForUser'
      | 'create'
      | 'replaceMeals'
      | 'replaceMeal'
    >
  >;
  let plannerSettingsService: Mocked<
    Pick<PlannerSettingsService, 'findForPlanning'>
  >;
  let foodsService: Mocked<Pick<FoodsService, 'listAllowedForPlanning'>>;
  let mealFeedbackService: Mocked<
    Pick<MealFeedbackService, 'getLikedAndDislikedMeals' | 'getRatingsForPlan'>
  >;

  beforeEach(async () => {
    fakeModel = new FakeModel();
    mealPlansRepository = {
      findByWeekForUser: vi.fn<MealPlansRepository['findByWeekForUser']>(),
      findByIdForUser: vi.fn<MealPlansRepository['findByIdForUser']>(),
      create: vi.fn<MealPlansRepository['create']>(),
      replaceMeals: vi.fn<MealPlansRepository['replaceMeals']>(),
      replaceMeal: vi.fn<MealPlansRepository['replaceMeal']>(),
    };
    plannerSettingsService = {
      findForPlanning: vi.fn<PlannerSettingsService['findForPlanning']>(),
    };
    foodsService = {
      listAllowedForPlanning: vi.fn<FoodsService['listAllowedForPlanning']>(),
    };
    mealFeedbackService = {
      getLikedAndDislikedMeals:
        vi.fn<MealFeedbackService['getLikedAndDislikedMeals']>(),
      getRatingsForPlan: vi.fn<MealFeedbackService['getRatingsForPlan']>(),
    };

    // By default: the week has no plan yet, the user's settings and foods load, and the
    // new plan is stored. The tests check what was passed to create(), not its result.
    mealPlansRepository.findByWeekForUser.mockResolvedValue(null);
    mealPlansRepository.create.mockResolvedValue(existingMealPlan);
    mealPlansRepository.replaceMeals.mockResolvedValue(existingMealPlan);
    mealPlansRepository.replaceMeal.mockResolvedValue(existingMealPlan);
    plannerSettingsService.findForPlanning.mockResolvedValue(
      storedPlannerSettings,
    );
    foodsService.listAllowedForPlanning.mockResolvedValue(allowedFoods);
    mealFeedbackService.getLikedAndDislikedMeals.mockResolvedValue({
      likedMealNames: [],
      dislikedMealNames: [],
    });
    mealFeedbackService.getRatingsForPlan.mockResolvedValue(new Map());

    const module: TestingModule = await Test.createTestingModule({
      // The real AiService on the fake model, so generateObject() validates answers with
      // the real schema. One attempt per call: a failure is not retried in tests.
      imports: [
        AiModule.forRoot({
          models: { default: fakeModel },
          defaults: { retry: { attempts: 1 } },
        }),
      ],
      providers: [
        MealGenerationService,
        MealPlansService,
        WeekGenerator,
        MealSwapper,
        PlanningDataLoader,
        { provide: MealPlansRepository, useValue: mealPlansRepository },
        { provide: PlannerSettingsService, useValue: plannerSettingsService },
        { provide: FoodsService, useValue: foodsService },
        { provide: MealFeedbackService, useValue: mealFeedbackService },
      ],
    }).compile();

    service = module.get<MealGenerationService>(MealGenerationService);
  });

  describe('generatePlan', () => {
    // The data generatePlan() passed to the repository to store the new plan.
    const storedPlanData = () => mealPlansRepository.create.mock.calls[0][0];

    // Only the date is faked: a Wednesday in the week of WEEK_START_DATE.
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date('2026-12-23T12:00:00.000Z'),
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    describe('allowed weeks', () => {
      it('should store the plan when the week is the next one', async () => {
        fakeModel.reply({ object: validMealTemplates });

        await service.generatePlan(USER_ID, '2026-12-27');

        expect(storedPlanData().weekStartDate).toBe('2026-12-27');
      });

      it.each([
        ['over', '2026-12-13'],
        ['two weeks ahead', '2027-01-03'],
      ])(
        'should throw UnprocessableEntityException without calling the LLM when the week is %s',
        async (_description, weekStartDate) => {
          await expect(
            service.generatePlan(USER_ID, weekStartDate),
          ).rejects.toThrow(UnprocessableEntityException);

          expect(fakeModel.calls).toHaveLength(0);
          expect(mealPlansRepository.create).not.toHaveBeenCalled();
        },
      );

      it.each([
        [
          "next week by the user's date when it is already Sunday for them",
          '2026-12-26T23:00:00.000Z',
          '2027-01-03',
        ],
        [
          "this week by the user's date when it is still Saturday for them",
          '2026-12-27T01:00:00.000Z',
          '2026-12-20',
        ],
      ])(
        'should store the plan for %s',
        async (_description, serverTime, weekStartDate) => {
          vi.setSystemTime(new Date(serverTime));
          fakeModel.reply({ object: validMealTemplates });

          await service.generatePlan(USER_ID, weekStartDate);

          expect(mealPlansRepository.create).toHaveBeenCalledTimes(1);
        },
      );
    });

    it("should ask the LLM once with the system prompt and the user's allowed foods when the week has no plan", async () => {
      fakeModel.reply({ object: validMealTemplates });

      await expect(
        service.generatePlan(USER_ID, WEEK_START_DATE),
      ).resolves.toMatchObject({ id: existingMealPlan.id });

      expect(fakeModel.calls).toHaveLength(1);
      expect(fakeModel.lastCall?.instructions).toBe(SYSTEM_PROMPT);
      expect(fakeModel.lastCall?.lastUserMessage).toContain(CHICKEN_ID);
      expect(fakeModel.lastCall?.lastUserMessage).toContain(RICE_ID);
    });

    it('should tell the LLM which meals the user likes and dislikes when they rated some', async () => {
      mealFeedbackService.getLikedAndDislikedMeals.mockResolvedValue({
        likedMealNames: ['Tuna pasta'],
        dislikedMealNames: ['Lentil soup'],
      });
      fakeModel.reply({ object: validMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      expect(mealFeedbackService.getLikedAndDislikedMeals).toHaveBeenCalledWith(
        USER_ID,
      );
      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        'The user likes these meals: Tuna pasta.',
      );
      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        'The user dislikes these meals: Lentil soup.',
      );
    });

    it('should not mention likes or dislikes when the user rated no meals', async () => {
      fakeModel.reply({ object: validMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      expect(fakeModel.lastCall?.lastUserMessage).not.toContain(
        'The user likes',
      );
      expect(fakeModel.lastCall?.lastUserMessage).not.toContain(
        'The user dislikes',
      );
    });

    it('should tell the LLM only the favorite foods it is offered when the user has favorites', async () => {
      plannerSettingsService.findForPlanning.mockResolvedValue({
        ...storedPlannerSettings,
        favoriteCatalogFoods: [{ id: CHICKEN_ID }, { id: EGGS_ID }],
      });
      foodsService.listAllowedForPlanning.mockResolvedValue([
        chicken,
        rice,
        oats,
      ]);
      fakeModel.reply({ object: cheapMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        "The user's favorite foods: Chicken breast.",
      );
    });

    it('should not mention favorite foods when the user has none', async () => {
      fakeModel.reply({ object: validMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      expect(fakeModel.lastCall?.lastUserMessage).not.toContain(
        'favorite foods',
      );
    });

    it("should store the plan for the user's week with a copy of their settings when the LLM answers", async () => {
      fakeModel.reply({ object: validMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      expect(mealPlansRepository.create).toHaveBeenCalledTimes(1);
      expect(storedPlanData()).toMatchObject({
        userId: USER_ID,
        weekStartDate: WEEK_START_DATE,
        targetKcal: 2400,
        weeklyBudget: storedPlannerSettings.weeklyBudget,
        mealsPerDay: 3,
        varietyStyle: 'MEAL_PREP',
      });
    });

    it("should rotate each mealtime's meals over 7 days when the LLM writes 2 meals per mealtime", async () => {
      fakeModel.reply({ object: validMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      const { plannedMeals } = storedPlanData();
      expect(plannedMeals).toHaveLength(7 * 3);
      const breakfastNames = plannedMeals
        .filter(({ mealTime }) => mealTime === 'BREAKFAST')
        .map(({ name }) => name);
      expect(breakfastNames).toEqual([
        'Oatmeal with eggs',
        'Egg and oat pancakes',
        'Oatmeal with eggs',
        'Egg and oat pancakes',
        'Oatmeal with eggs',
        'Egg and oat pancakes',
        'Oatmeal with eggs',
      ]);
    });

    it("should round each portion to its food's step when scaling a meal to its calorie share", async () => {
      fakeModel.reply({ object: validMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      // 2400 kcal / 3 meals = 800 kcal. 150 g chicken + 80 g rice = 535.5 kcal, so ×1.49:
      // 224 g chicken → 225 (step 25), 119.5 g rice → 120 (step 20).
      const sundayLunch = storedPlanData().plannedMeals.find(
        ({ dayIndex, mealTime }) => dayIndex === 0 && mealTime === 'LUNCH',
      );
      expect(sundayLunch?.items).toEqual([
        expect.objectContaining({ catalogFoodId: CHICKEN_ID, quantity: 225 }),
        expect.objectContaining({ catalogFoodId: RICE_ID, quantity: 120 }),
      ]);
    });

    it("should cap each portion at its food's max portion when scaling would go past it", async () => {
      fakeModel.reply({ object: validMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      // 60 g oats + 2 eggs = 377.4 kcal, so ×2.12: 127 g oats → max 100, 4.2 eggs → 4.
      const sundayBreakfast = storedPlanData().plannedMeals.find(
        ({ dayIndex, mealTime }) => dayIndex === 0 && mealTime === 'BREAKFAST',
      );
      expect(sundayBreakfast?.items).toEqual([
        expect.objectContaining({ catalogFoodId: OATS_ID, quantity: 100 }),
        expect.objectContaining({ catalogFoodId: EGGS_ID, quantity: 4 }),
      ]);
    });

    it("should copy the catalog food's name, nutrition and price into each item when storing the plan", async () => {
      fakeModel.reply({ object: validMealTemplates });

      await service.generatePlan(USER_ID, WEEK_START_DATE);

      const firstItem = storedPlanData().plannedMeals[0].items[0];
      expect(firstItem).toEqual({
        catalogFoodId: OATS_ID,
        name: oats.name,
        category: oats.category,
        measuredPer: oats.measuredPer,
        kcal: oats.kcal,
        proteinG: oats.proteinG,
        carbsG: oats.carbsG,
        fatG: oats.fatG,
        price: oats.estimatedPrice,
        priceQuantity: oats.estimatedPriceQuantity,
        quantity: 100,
      });
    });

    it('should throw ConflictException without calling the LLM when the week already has a plan', async () => {
      mealPlansRepository.findByWeekForUser.mockResolvedValue(existingMealPlan);

      await expect(
        service.generatePlan(USER_ID, WEEK_START_DATE),
      ).rejects.toThrow(ConflictException);

      expect(fakeModel.calls).toHaveLength(0);
    });

    // With a 100 ILS budget, validMealTemplates' week costs about 183 ILS and cheapMealTemplates' about 27 ILS.
    describe('weekly budget', () => {
      beforeEach(() => {
        plannerSettingsService.findForPlanning.mockResolvedValue({
          ...storedPlannerSettings,
          weeklyBudget: new Prisma.Decimal('100'),
        });
      });

      it("should ask the LLM again with the last week's cost when the week is over budget", async () => {
        fakeModel.reply(
          { object: validMealTemplates },
          { object: cheapMealTemplates },
        );

        await service.generatePlan(USER_ID, WEEK_START_DATE);

        expect(fakeModel.calls).toHaveLength(2);
        expect(fakeModel.calls[0].lastUserMessage).not.toContain('over the');
        expect(fakeModel.lastCall?.lastUserMessage).toContain(
          'over the 100.00 ILS budget',
        );
        const [planData] = mealPlansRepository.create.mock.calls[0];
        expect(planData.plannedMeals[0].name).toBe('Plain oatmeal');
      });

      it('should throw UnprocessableEntityException after 2 retries when every week is over budget', async () => {
        fakeModel.reply(
          { object: validMealTemplates },
          { object: validMealTemplates },
          { object: validMealTemplates },
        );

        await expect(
          service.generatePlan(USER_ID, WEEK_START_DATE),
        ).rejects.toThrow(UnprocessableEntityException);

        expect(fakeModel.calls).toHaveLength(3);
        expect(mealPlansRepository.create).not.toHaveBeenCalled();
      });
    });
  });

  describe('regeneratePlan', () => {
    it("should throw NotFoundException without calling the LLM when the plan is not the user's", async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(null);

      await expect(
        service.regeneratePlan(USER_ID, existingMealPlan.id),
      ).rejects.toThrow(NotFoundException);

      expect(mealPlansRepository.findByIdForUser).toHaveBeenCalledWith(
        existingMealPlan.id,
        USER_ID,
      );
      expect(fakeModel.calls).toHaveLength(0);
      expect(mealPlansRepository.replaceMeals).not.toHaveBeenCalled();
    });

    it("should tell the LLM not to repeat the plan's current meals when regenerating", async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );
      fakeModel.reply({ object: validMealTemplates });

      await service.regeneratePlan(USER_ID, existingMealPlan.id);

      expect(fakeModel.calls).toHaveLength(1);
      expect(fakeModel.lastCall?.lastUserMessage).toContain('Old oatmeal bowl');
      expect(fakeModel.lastCall?.lastUserMessage).toContain('Old chicken wrap');
    });

    it('should leave out a liked meal when it is already in the plan being regenerated', async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );
      mealFeedbackService.getLikedAndDislikedMeals.mockResolvedValue({
        likedMealNames: ['Old chicken wrap', 'Tuna pasta'],
        dislikedMealNames: [],
      });
      fakeModel.reply({ object: validMealTemplates });

      await service.regeneratePlan(USER_ID, existingMealPlan.id);

      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        'The user likes these meals: Tuna pasta.',
      );
    });

    it("should replace the plan's meals with a new week for the same week when no meal is eaten", async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(existingMealPlan);
      fakeModel.reply({ object: validMealTemplates });

      await expect(
        service.regeneratePlan(USER_ID, existingMealPlan.id),
      ).resolves.toMatchObject({
        id: existingMealPlan.id,
      });

      expect(mealPlansRepository.replaceMeals).toHaveBeenCalledTimes(1);
      const [replacedPlanId, replacementData] =
        mealPlansRepository.replaceMeals.mock.calls[0];
      expect(replacedPlanId).toBe(existingMealPlan.id);
      expect(replacementData.plannedMeals).toHaveLength(7 * 3);
      expect(replacementData.plannedMeals[0].name).toBe('Oatmeal with eggs');
      expect(mealPlansRepository.create).not.toHaveBeenCalled();
    });

    it('should create no meal for the day and mealtime of an eaten meal when regenerating', async () => {
      // Sunday's breakfast is eaten in savedMealPlanWithMeals.
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );
      fakeModel.reply({ object: validMealTemplates });

      await service.regeneratePlan(USER_ID, existingMealPlan.id);

      const [, replacementData] =
        mealPlansRepository.replaceMeals.mock.calls[0];
      expect(replacementData.plannedMeals).toHaveLength(7 * 3 - 1);
      expect(replacementData.plannedMeals).not.toContainEqual(
        expect.objectContaining({ dayIndex: 0, mealTime: 'BREAKFAST' }),
      );
      expect(replacementData.plannedMeals[0]).toMatchObject({
        dayIndex: 0,
        mealTime: 'LUNCH',
      });
    });
  });

  describe('swapMeal', () => {
    // In savedMealPlanWithMeals: …402 is an eaten breakfast, …403 a lunch not eaten yet.
    const EATEN_MEAL_ID = '00000000-0000-4000-8000-000000000402';
    const UNEATEN_LUNCH_ID = '00000000-0000-4000-8000-000000000403';
    // The lunch is on Sunday, 2026-12-20.
    const LUNCH_DATE = '2026-12-20';
    const DAY_AFTER_LUNCH = '2026-12-21';
    const mealRef = (mealId: string, today = LUNCH_DATE) => ({
      userId: USER_ID,
      mealPlanId: existingMealPlan.id,
      mealId,
      today,
    });

    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date(`${LUNCH_DATE}T12:00:00.000Z`),
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const swappedLunch: { meals: GeneratedMeal[] } = {
      meals: [
        {
          mealTime: 'LUNCH',
          name: 'Chicken rice bowl',
          items: [
            { foodId: CHICKEN_ID, quantity: 150 },
            { foodId: RICE_ID, quantity: 80 },
          ],
        },
      ],
    };

    it("should throw NotFoundException without calling the LLM when the plan is not the user's", async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(null);

      await expect(service.swapMeal(mealRef(UNEATEN_LUNCH_ID))).rejects.toThrow(
        NotFoundException,
      );

      expect(mealPlansRepository.findByIdForUser).toHaveBeenCalledWith(
        existingMealPlan.id,
        USER_ID,
      );
      expect(fakeModel.calls).toHaveLength(0);
    });

    it('should throw NotFoundException without calling the LLM when the meal is not in the plan', async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );

      await expect(service.swapMeal(mealRef(PLANNED_MEAL_ID))).rejects.toThrow(
        NotFoundException,
      );

      expect(fakeModel.calls).toHaveLength(0);
    });

    it('should throw ConflictException without calling the LLM when the meal is already eaten', async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );

      await expect(service.swapMeal(mealRef(EATEN_MEAL_ID))).rejects.toThrow(
        ConflictException,
      );

      expect(fakeModel.calls).toHaveLength(0);
    });

    it("should throw UnprocessableEntityException without calling the LLM when the meal's day has passed", async () => {
      vi.setSystemTime(new Date(`${DAY_AFTER_LUNCH}T12:00:00.000Z`));
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );

      await expect(
        service.swapMeal(mealRef(UNEATEN_LUNCH_ID, DAY_AFTER_LUNCH)),
      ).rejects.toThrow(UnprocessableEntityException);

      expect(fakeModel.calls).toHaveLength(0);
    });

    it('should swap the meal when it is still that day for the user but already the next day on the server', async () => {
      vi.setSystemTime(new Date(`${DAY_AFTER_LUNCH}T03:00:00.000Z`));
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );
      fakeModel.reply({ object: swappedLunch });

      await expect(
        service.swapMeal(mealRef(UNEATEN_LUNCH_ID, LUNCH_DATE)),
      ).resolves.toMatchObject({
        id: existingMealPlan.id,
      });
    });

    it.each(['2026-12-18', '2026-12-22'])(
      "should throw UnprocessableEntityException when the user's date is %s, 2 days from the server's",
      async (today) => {
        mealPlansRepository.findByIdForUser.mockResolvedValue(
          savedMealPlanWithMeals,
        );

        await expect(
          service.swapMeal(mealRef(UNEATEN_LUNCH_ID, today)),
        ).rejects.toThrow(UnprocessableEntityException);

        expect(fakeModel.calls).toHaveLength(0);
      },
    );

    it("should replace only that meal with the LLM's new one when the meal is not eaten yet", async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );
      fakeModel.reply({ object: swappedLunch });

      await expect(
        service.swapMeal(mealRef(UNEATEN_LUNCH_ID)),
      ).resolves.toMatchObject({ id: existingMealPlan.id });

      expect(fakeModel.calls).toHaveLength(1);
      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        'Write 1 meal for LUNCH.',
      );
      expect(fakeModel.lastCall?.lastUserMessage).toContain('Old chicken wrap');
      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        '803 kcal, 78 g protein, 95 g carbs, 9 g fat',
      );
      expect(mealPlansRepository.replaceMeal).toHaveBeenCalledWith({
        mealPlanId: existingMealPlan.id,
        mealId: UNEATEN_LUNCH_ID,
        meal: {
          name: 'Chicken rice bowl',
          items: [
            expect.objectContaining({
              catalogFoodId: CHICKEN_ID,
              quantity: 225,
            }),
            expect.objectContaining({ catalogFoodId: RICE_ID, quantity: 120 }),
          ],
        },
      });
    });

    it('should tell the LLM the likes not in the plan and the dislikes when swapping', async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );
      mealFeedbackService.getLikedAndDislikedMeals.mockResolvedValue({
        likedMealNames: ['Old oatmeal bowl', 'Tuna pasta'],
        dislikedMealNames: ['Lentil soup'],
      });
      fakeModel.reply({ object: swappedLunch });

      await service.swapMeal(mealRef(UNEATEN_LUNCH_ID));

      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        'The user likes these meals: Tuna pasta.',
      );
      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        'The user dislikes these meals: Lentil soup.',
      );
    });

    it("should tell the LLM the user's favorite foods when swapping", async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );
      plannerSettingsService.findForPlanning.mockResolvedValue({
        ...storedPlannerSettings,
        favoriteCatalogFoods: [{ id: RICE_ID }],
      });
      fakeModel.reply({ object: swappedLunch });

      await service.swapMeal(mealRef(UNEATEN_LUNCH_ID));

      expect(fakeModel.lastCall?.lastUserMessage).toContain(
        "The user's favorite foods: White rice (dry).",
      );
    });

    it.each([
      { planDiet: 'VEGAN', currentDiet: 'OMNIVORE' },
      { planDiet: 'OMNIVORE', currentDiet: 'VEGAN' },
    ] as const)(
      "should offer only foods that fit both diets when the plan is $planDiet and the user's diet is now $currentDiet",
      async ({ planDiet, currentDiet }) => {
        mealPlansRepository.findByIdForUser.mockResolvedValue({
          ...savedMealPlanWithMeals,
          dietType: planDiet,
        });
        plannerSettingsService.findForPlanning.mockResolvedValue({
          ...storedPlannerSettings,
          dietType: currentDiet,
        });
        fakeModel.reply({ object: swappedLunch });

        await service.swapMeal(mealRef(UNEATEN_LUNCH_ID));

        expect(foodsService.listAllowedForPlanning).toHaveBeenCalledWith(
          expect.objectContaining({ dietTypes: [currentDiet, planDiet] }),
        );
      },
    );

    it("should keep the replaced meal's calories when the day's other meals already reach the target", async () => {
      const [breakfast, lunch, dinner] = savedMealPlanWithMeals.plannedMeals;
      // Dinner alone is 2070 kcal, so breakfast and dinner pass the 2400 kcal target.
      const heavyDinner = {
        ...dinner,
        items: [
          plannedItem(dinner.id, chicken, 600),
          plannedItem(dinner.id, rice, 300),
        ],
      };
      mealPlansRepository.findByIdForUser.mockResolvedValue({
        ...savedMealPlanWithMeals,
        plannedMeals: [breakfast, lunch, heavyDinner],
      });
      fakeModel.reply({ object: swappedLunch });

      await service.swapMeal(mealRef(UNEATEN_LUNCH_ID));

      expect(mealPlansRepository.replaceMeal).toHaveBeenCalledWith(
        expect.objectContaining({
          meal: {
            name: 'Chicken rice bowl',
            items: [
              expect.objectContaining({
                catalogFoodId: CHICKEN_ID,
                quantity: 225,
              }),
              expect.objectContaining({
                catalogFoodId: RICE_ID,
                quantity: 120,
              }),
            ],
          },
        }),
      );
    });

    describe('with a 25 ILS weekly budget', () => {
      const cheapLunch: { meals: GeneratedMeal[] } = {
        meals: [
          {
            mealTime: 'LUNCH',
            name: 'Plain rice',
            items: [{ foodId: RICE_ID, quantity: 150 }],
          },
        ],
      };

      beforeEach(() => {
        mealPlansRepository.findByIdForUser.mockResolvedValue({
          ...savedMealPlanWithMeals,
          weeklyBudget: new Prisma.Decimal('25'),
        });
      });

      it('should ask the LLM again with the week cost when the new meal puts the week over budget', async () => {
        fakeModel.reply({ object: swappedLunch }, { object: cheapLunch });

        await service.swapMeal(mealRef(UNEATEN_LUNCH_ID));

        expect(fakeModel.calls).toHaveLength(2);
        expect(fakeModel.calls[0].lastUserMessage).not.toContain('over the');
        expect(fakeModel.lastCall?.lastUserMessage).toContain(
          '29.03 ILS, over the 25.00 ILS budget',
        );
        expect(mealPlansRepository.replaceMeal.mock.calls[0][0].meal.name).toBe(
          'Plain rice',
        );
      });

      it('should throw UnprocessableEntityException after 2 retries when every new meal is over budget', async () => {
        fakeModel.reply(
          { object: swappedLunch },
          { object: swappedLunch },
          { object: swappedLunch },
        );

        await expect(
          service.swapMeal(mealRef(UNEATEN_LUNCH_ID)),
        ).rejects.toThrow(UnprocessableEntityException);

        expect(fakeModel.calls).toHaveLength(3);
        expect(mealPlansRepository.replaceMeal).not.toHaveBeenCalled();
      });
    });

    it('should throw ConflictException when the meal is marked as eaten while the LLM answers', async () => {
      mealPlansRepository.findByIdForUser.mockResolvedValue(
        savedMealPlanWithMeals,
      );
      mealPlansRepository.replaceMeal.mockResolvedValue(null);
      fakeModel.reply({ object: swappedLunch });

      await expect(service.swapMeal(mealRef(UNEATEN_LUNCH_ID))).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
