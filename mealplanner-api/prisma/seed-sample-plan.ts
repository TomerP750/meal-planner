// Seeds one week's sample meal plan for a seeded user (seed-demo-user.ts, seed-users.ts),
// so the dashboard has a full week without an LLM call.
//
// The plan follows that user's planner settings (mealtimes, diet, foods to avoid)
// and replaces their plan for the current week if one exists. Portions are sized to the
// calorie target by the same code that sizes the LLM's meals. The plan is stored as a draft.
import { DAYS_PER_WEEK, mealTimesForDay, type MealTime } from '@mealplanner/shared';
import type {
  CatalogFood,
  PlannerSettings,
  Prisma,
  PrismaClient,
} from '../src/generated/prisma/client';
import type { GeneratedMeal } from '../src/modules/meal-plans/ai/meal-plan-llm.schemas';
import { calculateMealKcalTarget } from '../src/modules/meal-plans/utils/calculations/calculate-kcal-targets';
import { calculatePortions } from '../src/modules/meal-plans/utils/calculations/calculate-portions';

const LIGHT_MEAL_TIMES: readonly MealTime[] = ['BREAKFAST', 'MID_MORNING', 'AFTERNOON', 'SNACK'];

/** A food from the catalog by name, with its amount in grams or units (per its measuredPer). */
type TemplateItem = { foodName: string; quantity: number };
type MealTemplate = { name: string; items: TemplateItem[] };

// Quantities set each meal's mix of foods; sizing scales and rounds them.
// prettier-ignore
const LIGHT_MEALS: MealTemplate[] = [
  { name: 'Oat and banana bowl', items: [{ foodName: 'Rolled oats', quantity: 60 }, { foodName: 'Milk 3%', quantity: 200 }, { foodName: 'Banana', quantity: 1 }] },
  { name: 'Yogurt with almonds and apple', items: [{ foodName: 'Greek yogurt 0%', quantity: 200 }, { foodName: 'Almonds', quantity: 20 }, { foodName: 'Apple', quantity: 1 }] },
  { name: 'Eggs on toast', items: [{ foodName: 'Eggs', quantity: 2 }, { foodName: 'Whole wheat bread', quantity: 2 }, { foodName: 'Tomatoes', quantity: 100 }] },
  { name: 'Rice cakes with hummus', items: [{ foodName: 'Rice cakes', quantity: 3 }, { foodName: 'Hummus', quantity: 50 }, { foodName: 'Cucumbers', quantity: 100 }] },
  { name: 'Soy oat bowl', items: [{ foodName: 'Rolled oats', quantity: 60 }, { foodName: 'Soy drink', quantity: 200 }, { foodName: 'Apple', quantity: 1 }] },
];

// prettier-ignore
const MAIN_MEALS: MealTemplate[] = [
  { name: 'Chicken, rice and broccoli', items: [{ foodName: 'Chicken breast', quantity: 150 }, { foodName: 'White rice (dry)', quantity: 80 }, { foodName: 'Frozen broccoli', quantity: 150 }, { foodName: 'Olive oil', quantity: 10 }] },
  { name: 'Salmon with potatoes', items: [{ foodName: 'Salmon fillet', quantity: 150 }, { foodName: 'Potatoes', quantity: 250 }, { foodName: 'Bell peppers', quantity: 100 }] },
  { name: 'Beef and tomato pasta', items: [{ foodName: 'Lean ground beef', quantity: 125 }, { foodName: 'Pasta (dry)', quantity: 80 }, { foodName: 'Tomatoes', quantity: 150 }] },
  { name: 'Tofu quinoa bowl', items: [{ foodName: 'Firm tofu', quantity: 150 }, { foodName: 'Quinoa (dry)', quantity: 60 }, { foodName: 'Frozen mixed vegetables', quantity: 150 }, { foodName: 'Olive oil', quantity: 10 }] },
  { name: 'Lentils and rice', items: [{ foodName: 'Red lentils (dry)', quantity: 60 }, { foodName: 'White rice (dry)', quantity: 60 }, { foodName: 'Tomatoes', quantity: 100 }] },
  { name: 'Chickpea bulgur salad', items: [{ foodName: 'Canned chickpeas', quantity: 150 }, { foodName: 'Bulgur (dry)', quantity: 60 }, { foodName: 'Cucumbers', quantity: 100 }, { foodName: 'Raw tahini', quantity: 20 }] },
];

type SettingsWithAvoidedFoods = PlannerSettings & { avoidedCatalogFoods: { id: string }[] };

/** Seeds the sample plan for the user with this email. Run after seeding that user. */
export async function seedSamplePlan(prisma: PrismaClient, email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { plannerSettings: { include: { avoidedCatalogFoods: { select: { id: true } } } } },
  });
  if (!user?.plannerSettings) {
    throw new Error(`The user ${email} has no planner settings. Seed the user first.`);
  }

  const settings = user.plannerSettings;
  const foodsByName = await findAllowedFoodsByName(prisma, settings);
  const weekStartDate = currentWeekSunday();
  const plannedMeals = buildPlannedMeals(settings, foodsByName);

  await prisma.$transaction([
    prisma.mealPlan.deleteMany({ where: { userId: user.id, weekStartDate } }),
    prisma.mealPlan.create({
      data: {
        userId: user.id,
        weekStartDate,
        ...copySettingsSnapshot(settings),
        plannedMeals: { create: plannedMeals },
      },
    }),
  ]);
  console.log(
    `Seeded a sample meal plan for ${email}, week of ${weekStartDate.toISOString().slice(0, 10)}.`,
  );
}

/** Catalog foods the user may eat: fits their diet, no avoided allergen, not an avoided food. */
async function findAllowedFoodsByName(
  prisma: PrismaClient,
  settings: SettingsWithAvoidedFoods,
): Promise<Map<string, CatalogFood>> {
  const avoidedFoodIds = settings.avoidedCatalogFoods.map(({ id }) => id);
  const foods = await prisma.catalogFood.findMany({
    where: {
      dietTypes: { has: settings.dietType },
      NOT: [{ allergens: { hasSome: settings.avoidedAllergens } }, { id: { in: avoidedFoodIds } }],
    },
  });
  return new Map(foods.map((food) => [food.name, food]));
}

/** Sunday of the current week, at midnight UTC (weeks start on Sunday). */
function currentWeekSunday(): Date {
  const today = new Date();
  return new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - today.getUTCDay()),
  );
}

function copySettingsSnapshot(settings: PlannerSettings) {
  return {
    goalType: settings.goalType,
    targetKcal: settings.targetKcal,
    proteinG: settings.proteinG,
    carbsG: settings.carbsG,
    fatG: settings.fatG,
    weeklyBudget: settings.weeklyBudget,
    mealsPerDay: settings.mealsPerDay,
    includeSnack: settings.includeSnack,
    dietType: settings.dietType,
    varietyStyle: settings.varietyStyle,
  };
}

/**
 * Seven days of the user's mealtimes, each filled from the templates whose foods
 * are all allowed. VARIETY rotates templates by day; MEAL_PREP repeats each mealtime's
 * meal all week.
 */
function buildPlannedMeals(
  settings: PlannerSettings,
  foodsByName: Map<string, CatalogFood>,
): Prisma.PlannedMealUncheckedCreateWithoutMealPlanInput[] {
  const mealTimes = mealTimesForDay(settings.mealsPerDay, settings.includeSnack);
  const allowedFoods = [...foodsByName.values()];
  const mealKcalTarget = calculateMealKcalTarget(settings);
  const plannedMeals: Prisma.PlannedMealUncheckedCreateWithoutMealPlanInput[] = [];

  for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
    const unsizedMeals = mealTimes.map((mealTime, mealTimeIndex) => {
      const templates = allowedTemplates(mealTime, foodsByName);
      const rotation = settings.varietyStyle === 'VARIETY' ? dayIndex + mealTimeIndex : mealTimeIndex;
      return toUnsizedMeal(templates[rotation % templates.length], mealTime, foodsByName);
    });
    for (const { items, ...meal } of calculatePortions(unsizedMeals, allowedFoods, mealKcalTarget)) {
      plannedMeals.push({ ...meal, dayIndex, items: { create: items } });
    }
  }
  return plannedMeals;
}

function allowedTemplates(mealTime: MealTime, foodsByName: Map<string, CatalogFood>): MealTemplate[] {
  const candidates = LIGHT_MEAL_TIMES.includes(mealTime) ? LIGHT_MEALS : MAIN_MEALS;
  const allowed = candidates.filter((template) =>
    template.items.every((item) => foodsByName.has(item.foodName)),
  );
  if (allowed.length === 0) {
    throw new Error(`No sample meal fits this user's diet and foods to avoid for ${mealTime}.`);
  }
  return allowed;
}

/** The template in the shape the LLM answers with, so the app's own sizing code can take it. */
function toUnsizedMeal(
  template: MealTemplate,
  mealTime: MealTime,
  foodsByName: Map<string, CatalogFood>,
): GeneratedMeal {
  const items = template.items.map(({ foodName, quantity }) => {
    const food = foodsByName.get(foodName);
    if (!food) {
      throw new Error(`Sample meal food "${foodName}" is not in the allowed catalog.`);
    }
    return { foodId: food.id, quantity };
  });
  return { mealTime, name: template.name, items };
}
