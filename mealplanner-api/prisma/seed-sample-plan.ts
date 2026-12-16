// Seeds one week's sample meal plan for an existing user, so plan features (save,
// reopen, swap, grocery list) can be built before LLM generation exists.
//
// Opt-in: set SEED_PLAN_USER_EMAIL to the account to seed, for example
//   $env:SEED_PLAN_USER_EMAIL = 'you@example.com'; npm run seed -w mealplanner-api
// The plan follows that user's planner settings (meal slots, diet, foods to avoid)
// and replaces their plan for the current week if one exists. Portions are fixed,
// not fitted to the targets, so the plan is stored as MISSES_TARGETS and as a draft.
import { DAYS_PER_WEEK, mealSlotsForDay, type MealSlot } from '@mealplanner/shared';
import type {
  CatalogFood,
  PlannerSettings,
  Prisma,
  PrismaClient,
} from '../src/generated/prisma/client';

const SAMPLE_PLAN_USER_EMAIL_VARIABLE = 'SEED_PLAN_USER_EMAIL';

const LIGHT_SLOTS: readonly MealSlot[] = ['BREAKFAST', 'MID_MORNING', 'AFTERNOON', 'SNACK'];

/** A food from the catalog by name, with its amount in grams or units (per its measuredPer). */
type TemplateItem = { foodName: string; quantity: number };
type MealTemplate = { name: string; items: TemplateItem[] };

// Quantities sit on each food's portion step and within its min and max.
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

/** Seeds the sample plan when SEED_PLAN_USER_EMAIL is set; otherwise skips it. */
export async function seedSamplePlan(prisma: PrismaClient): Promise<void> {
  const email = process.env[SAMPLE_PLAN_USER_EMAIL_VARIABLE];
  if (!email) {
    console.log(`Skipped the sample meal plan: ${SAMPLE_PLAN_USER_EMAIL_VARIABLE} is not set.`);
    return;
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: { plannerSettings: { include: { avoidedCatalogFoods: { select: { id: true } } } } },
  });
  if (!user?.plannerSettings) {
    throw new Error(`No user with planner settings has the email ${email}. Sign up first.`);
  }

  const settings = user.plannerSettings;
  const foodsByName = await findAllowedFoodsByName(prisma, settings);
  const weekStartDate = currentWeekSunday();
  const plannedMeals = buildPlannedMeals(settings, foodsByName);

  await prisma.$transaction([
    prisma.mealPlan.deleteMany({ where: { userId: user.id, weekStartDate } }),
    prisma.mealPlan.create({
      data: {
        user: { connect: { id: user.id } },
        weekStartDate,
        status: 'MISSES_TARGETS',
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
 * Seven days of the user's meal slots, each filled from the templates whose foods
 * are all allowed. VARIETY rotates templates by day; MEAL_PREP repeats each slot's
 * meal all week.
 */
function buildPlannedMeals(
  settings: PlannerSettings,
  foodsByName: Map<string, CatalogFood>,
): Prisma.PlannedMealCreateWithoutMealPlanInput[] {
  const slots = mealSlotsForDay(settings.mealsPerDay, settings.includeSnack);
  const plannedMeals: Prisma.PlannedMealCreateWithoutMealPlanInput[] = [];

  for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
    slots.forEach((slot, slotIndex) => {
      const templates = allowedTemplates(slot, foodsByName);
      const rotation = settings.varietyStyle === 'VARIETY' ? dayIndex + slotIndex : slotIndex;
      const template = templates[rotation % templates.length];
      plannedMeals.push({
        dayIndex,
        slot,
        name: template.name,
        preparationSteps: [],
        items: { create: template.items.map((item) => snapshotItem(item, foodsByName)) },
      });
    });
  }
  return plannedMeals;
}

function allowedTemplates(slot: MealSlot, foodsByName: Map<string, CatalogFood>): MealTemplate[] {
  const candidates = LIGHT_SLOTS.includes(slot) ? LIGHT_MEALS : MAIN_MEALS;
  const allowed = candidates.filter((template) =>
    template.items.every((item) => foodsByName.has(item.foodName)),
  );
  if (allowed.length === 0) {
    throw new Error(`No sample meal fits this user's diet and foods to avoid for ${slot}.`);
  }
  return allowed;
}

/** Copies the catalog food's data onto the item (PRD FR-11 snapshot). */
function snapshotItem(
  { foodName, quantity }: TemplateItem,
  foodsByName: Map<string, CatalogFood>,
): Prisma.PlannedMealItemCreateWithoutPlannedMealInput {
  const food = foodsByName.get(foodName);
  if (!food) {
    throw new Error(`Sample meal food "${foodName}" is not in the allowed catalog.`);
  }
  return {
    catalogFood: { connect: { id: food.id } },
    name: food.name,
    category: food.category,
    measuredPer: food.measuredPer,
    kcal: food.kcal,
    proteinG: food.proteinG,
    carbsG: food.carbsG,
    fatG: food.fatG,
    price: food.estimatedPrice,
    priceQuantity: food.estimatedPriceQuantity,
    quantity,
  };
}
