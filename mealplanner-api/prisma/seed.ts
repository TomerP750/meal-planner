// Seeds the food catalog (PRD FR-5) and the demo user (see seed-demo-user.ts) with a sample
// meal plan (see seed-sample-plan.ts). In development it also seeds the admin account
// (see seed-users.ts), with its own sample plan.
// Run after migrating: `npm run seed -w mealplanner-api` locally, and
// `npm run seed:prod -w mealplanner-api` for the online database (no admin).
// Safe to run again: foods are matched by name and updated, never duplicated. The seeded
// users' plans for the current week are replaced.
//
// Nutrition is per 100 g (PER_100G) or per unit (PER_UNIT); dry weights for rice,
// pasta, oats and grains. Prices are rough Israeli supermarket estimates in ILS,
// for `estimatedPriceQuantity` grams or units. Users can set their own prices.
import { config as loadEnvFile } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  type Allergen,
  type DietType,
  type MealTime,
  type Prisma,
} from '../src/generated/prisma/client';
import { DEMO_USER_EMAIL } from '../src/modules/users/users.constants';
import { seedDemoUser } from './seed-demo-user';
import { seedSamplePlan } from './seed-sample-plan';
import { DEV_ADMIN_EMAIL, seedUsers } from './seed-users';

loadEnvFile({ path: `.env.${process.env.NODE_ENV}` });

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

// Diets a food fits. Vegan foods fit every diet; meat fits omnivores only.
const VEGAN: DietType[] = ['OMNIVORE', 'VEGETARIAN', 'VEGAN', 'PESCATARIAN'];
const VEGETARIAN: DietType[] = ['OMNIVORE', 'VEGETARIAN', 'PESCATARIAN'];
const FISH: DietType[] = ['OMNIVORE', 'PESCATARIAN'];
const MEAT: DietType[] = ['OMNIVORE'];

// Mealtimes a food suits.
const MAIN: MealTime[] = ['LUNCH', 'DINNER', 'EVENING'];
const LIGHT: MealTime[] = ['BREAKFAST', 'MID_MORNING', 'AFTERNOON', 'SNACK'];
const ANY: MealTime[] = [...LIGHT, ...MAIN];

type Food = Omit<Prisma.CatalogFoodCreateInput, 'avoidedBy' | 'plannedMealItems'>;

/** [kcal, protein g, carbs g, fat g] per 100 g or per unit. */
type Macros = [number, number, number, number];

function food(
  name: string,
  category: Food['category'],
  measuredPer: Food['measuredPer'],
  [kcal, proteinG, carbsG, fatG]: Macros,
  mealTimes: MealTime[],
  dietTypes: DietType[],
  allergens: Allergen[],
  [estimatedPrice, estimatedPriceQuantity]: [string, number],
  [portionStep, minPortion, maxPortion]: [number, number, number],
): Food {
  return {
    name,
    category,
    measuredPer,
    kcal,
    proteinG,
    carbsG,
    fatG,
    mealTimes,
    dietTypes,
    allergens,
    estimatedPrice,
    estimatedPriceQuantity,
    portionStep,
    minPortion,
    maxPortion,
  };
}

// prettier-ignore
const FOODS: Food[] = [
  // Protein
  food('Chicken breast',        'PROTEIN', 'PER_100G', [165, 31, 0, 3.6],  MAIN,  MEAT,       [],          ['40.00', 1000], [25, 100, 300]),
  food('Turkey breast',         'PROTEIN', 'PER_100G', [135, 29, 0, 1.5],  MAIN,  MEAT,       [],          ['45.00', 1000], [25, 100, 300]),
  food('Lean ground beef',      'PROTEIN', 'PER_100G', [170, 21, 0, 9],    MAIN,  MEAT,       [],          ['60.00', 1000], [25, 100, 250]),
  food('Canned tuna in water',  'PROTEIN', 'PER_100G', [116, 26, 0, 1],    ANY,   FISH,       ['FISH'],    ['28.00', 400],  [20, 60, 200]),
  food('Salmon fillet',         'PROTEIN', 'PER_100G', [208, 20, 0, 13],   MAIN,  FISH,       ['FISH'],    ['90.00', 1000], [25, 100, 250]),
  food('Frozen shrimp',         'PROTEIN', 'PER_100G', [99, 24, 0.2, 0.3], MAIN,  FISH,       ['SHELLFISH'], ['45.00', 800], [25, 100, 250]),
  food('Eggs',                  'PROTEIN', 'PER_UNIT', [72, 6.3, 0.4, 4.8], ANY,  VEGETARIAN, ['EGGS'],    ['14.00', 12],   [1, 1, 4]),
  food('Firm tofu',             'PROTEIN', 'PER_100G', [144, 15, 3, 8.7],  MAIN,  VEGAN,      ['SOY'],     ['12.00', 300],  [50, 100, 300]),
  food('Red lentils (dry)',     'PROTEIN', 'PER_100G', [352, 25, 60, 1],   MAIN,  VEGAN,      [],          ['12.00', 1000], [20, 40, 120]),
  food('Canned chickpeas',      'PROTEIN', 'PER_100G', [139, 7, 23, 2.6],  MAIN,  VEGAN,      [],          ['6.00', 400],   [50, 100, 250]),
  food('Whey protein powder',   'PROTEIN', 'PER_100G', [400, 80, 8, 6],    LIGHT, VEGETARIAN, ['MILK'],    ['180.00', 1000], [15, 30, 60]),

  // Dairy
  food('Cottage cheese 5%',     'DAIRY', 'PER_100G', [95, 10, 2, 5],      LIGHT, VEGETARIAN, ['MILK'],     ['7.00', 250],   [50, 100, 250]),
  food('Greek yogurt 0%',       'DAIRY', 'PER_100G', [59, 10, 3.6, 0.4],  LIGHT, VEGETARIAN, ['MILK'],     ['6.00', 200],   [50, 100, 300]),
  food('Milk 3%',               'DAIRY', 'PER_100G', [60, 3.3, 4.8, 3],   LIGHT, VEGETARIAN, ['MILK'],     ['7.00', 1000],  [50, 100, 400]),
  food('Yellow cheese',         'DAIRY', 'PER_100G', [350, 25, 1, 28],    ANY,   VEGETARIAN, ['MILK'],     ['60.00', 1000], [10, 20, 60]),
  food('Soy drink',             'DAIRY', 'PER_100G', [40, 3.3, 2.5, 1.8], LIGHT, VEGAN,      ['SOY'],      ['12.00', 1000], [50, 100, 400]),

  // Carbohydrates
  food('White rice (dry)',      'CARBOHYDRATE', 'PER_100G', [360, 7, 79, 0.6],  MAIN,  VEGAN, [],         ['9.00', 1000],  [20, 40, 150]),
  food('Pasta (dry)',           'CARBOHYDRATE', 'PER_100G', [371, 13, 75, 1.5], MAIN,  VEGAN, ['GLUTEN'], ['6.00', 500],   [20, 40, 150]),
  food('Rolled oats',           'CARBOHYDRATE', 'PER_100G', [389, 17, 66, 7],   LIGHT, VEGAN, ['GLUTEN'], ['9.00', 500],   [10, 30, 100]),
  food('Whole wheat bread',     'CARBOHYDRATE', 'PER_UNIT', [80, 4, 14, 1],     ANY,   VEGAN, ['GLUTEN'], ['12.00', 20],   [1, 1, 4]),
  food('Pita',                  'CARBOHYDRATE', 'PER_UNIT', [165, 5.5, 33, 0.7], ANY,  VEGAN, ['GLUTEN'], ['8.00', 10],    [1, 1, 2]),
  food('Potatoes',              'CARBOHYDRATE', 'PER_100G', [77, 2, 17, 0.1],   MAIN,  VEGAN, [],         ['6.00', 1000],  [50, 100, 400]),
  food('Sweet potatoes',        'CARBOHYDRATE', 'PER_100G', [86, 1.6, 20, 0.1], MAIN,  VEGAN, [],         ['8.00', 1000],  [50, 100, 400]),
  food('Quinoa (dry)',          'CARBOHYDRATE', 'PER_100G', [368, 14, 64, 6],   MAIN,  VEGAN, [],         ['20.00', 500],  [20, 40, 120]),
  food('Bulgur (dry)',          'CARBOHYDRATE', 'PER_100G', [342, 12, 76, 1.3], MAIN,  VEGAN, ['GLUTEN'], ['8.00', 500],   [20, 40, 120]),
  food('Rice cakes',            'CARBOHYDRATE', 'PER_UNIT', [35, 0.7, 7.3, 0.3], LIGHT, VEGAN, [],        ['7.00', 20],    [1, 2, 6]),

  // Fats
  food('Olive oil',             'FAT', 'PER_100G', [884, 0, 0, 100],  ANY,   VEGAN, [],            ['40.00', 1000], [5, 5, 20]),
  food('Peanut butter',         'FAT', 'PER_100G', [588, 25, 20, 50], LIGHT, VEGAN, ['PEANUTS'],   ['18.00', 500],  [10, 10, 40]),
  food('Raw tahini',            'FAT', 'PER_100G', [595, 17, 21, 54], ANY,   VEGAN, ['SESAME'],    ['14.00', 500],  [10, 10, 40]),
  food('Almonds',               'FAT', 'PER_100G', [579, 21, 22, 50], LIGHT, VEGAN, ['TREE_NUTS'], ['35.00', 500],  [10, 10, 40]),
  food('Walnuts',               'FAT', 'PER_100G', [654, 15, 14, 65], LIGHT, VEGAN, ['TREE_NUTS'], ['40.00', 500],  [10, 10, 40]),
  food('Avocado',               'FAT', 'PER_100G', [160, 2, 9, 15],   ANY,   VEGAN, [],            ['15.00', 1000], [25, 50, 150]),

  // Fruit and vegetables
  food('Banana',                'FRUIT_VEGETABLE', 'PER_UNIT', [105, 1.3, 27, 0.4], LIGHT, VEGAN, [], ['8.00', 8],     [1, 1, 2]),
  food('Apple',                 'FRUIT_VEGETABLE', 'PER_UNIT', [95, 0.5, 25, 0.3],  LIGHT, VEGAN, [], ['10.00', 6],    [1, 1, 2]),
  food('Tomatoes',              'FRUIT_VEGETABLE', 'PER_100G', [18, 0.9, 3.9, 0.2], ANY,   VEGAN, [], ['7.00', 1000],  [50, 50, 300]),
  food('Cucumbers',             'FRUIT_VEGETABLE', 'PER_100G', [15, 0.7, 3.6, 0.1], ANY,   VEGAN, [], ['6.00', 1000],  [50, 50, 300]),
  food('Frozen broccoli',       'FRUIT_VEGETABLE', 'PER_100G', [34, 2.8, 7, 0.4],   MAIN,  VEGAN, [], ['10.00', 800],  [50, 100, 300]),
  food('Frozen mixed vegetables', 'FRUIT_VEGETABLE', 'PER_100G', [65, 3, 13, 0.5],  MAIN,  VEGAN, [], ['10.00', 800],  [50, 100, 300]),
  food('Bell peppers',          'FRUIT_VEGETABLE', 'PER_100G', [31, 1, 6, 0.3],     ANY,   VEGAN, [], ['10.00', 1000], [50, 50, 250]),

  // Other
  food('Hummus',                'OTHER', 'PER_100G', [230, 7, 11, 18], ANY, VEGAN, ['SESAME'], ['8.00', 400], [25, 50, 150]),
];

async function seedCatalogFoods(): Promise<void> {
  for (const catalogFood of FOODS) {
    await prisma.catalogFood.upsert({
      where: { name: catalogFood.name },
      create: catalogFood,
      update: catalogFood,
    });
  }
  console.log(`Seeded ${FOODS.length} catalog foods.`);
}

async function main(): Promise<void> {
  await seedCatalogFoods();
  await seedDemoUser(prisma);
  await seedSamplePlan(prisma, DEMO_USER_EMAIL);

  // The development admin's password is in the code, so it must never exist online.
  if (process.env.NODE_ENV !== 'development') {
    return;
  }
  await seedUsers(prisma);
  await seedSamplePlan(prisma, DEV_ADMIN_EMAIL);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
