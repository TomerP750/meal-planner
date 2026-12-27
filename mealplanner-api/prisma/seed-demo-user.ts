// Seeds "Demo User", the shared account recruiters and visitors try the app with.
// Runs in production too: its password is random and never stored or shown, so nobody can
// sign in to it with a password.
//
// Safe to run again: the account, measurements and settings go back to the values below.
import { randomBytes } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { PrismaClient } from '../src/generated/prisma/client';
import { DEMO_USER_EMAIL } from '../src/modules/users/users.constants';

const RANDOM_PASSWORD_BYTES = 32;

const DEMO_BODY_MEASUREMENTS = {
  heightCm: 170,
  weightKg: 68,
  age: 28,
  equationOption: 'FEMALE',
  activityLevel: 'MODERATE',
} as const;

// About maintenance for the measurements above; 4·120 + 4·272 + 9·70 = 2198 kcal.
const DEMO_PLANNER_SETTINGS = {
  goalType: 'MAINTAIN',
  targetKcal: 2200,
  proteinG: 120,
  carbsG: 272,
  fatG: 70,
  mealsPerDay: 4,
  includeSnack: false,
  dietType: 'OMNIVORE',
  varietyStyle: 'VARIETY',
  weeklyBudget: '300.00',
  isAutoGenerateEnabled: false,
} as const;

export async function seedDemoUser(prisma: PrismaClient): Promise<void> {
  const passwordHash = await new PasswordHasher().hash(
    randomBytes(RANDOM_PASSWORD_BYTES).toString('base64url'),
  );
  const account = {
    firstName: 'Demo',
    lastName: 'User',
    passwordHash,
    avatarUrl: null,
    role: 'USER',
  } as const;
  const plannerSettings = { ...DEMO_PLANNER_SETTINGS, avoidedAllergens: [] };

  await prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    create: {
      ...account,
      email: DEMO_USER_EMAIL,
      bodyMeasurements: { create: DEMO_BODY_MEASUREMENTS },
      plannerSettings: { create: plannerSettings },
    },
    update: {
      ...account,
      bodyMeasurements: {
        upsert: { create: DEMO_BODY_MEASUREMENTS, update: DEMO_BODY_MEASUREMENTS },
      },
      plannerSettings: {
        upsert: {
          create: plannerSettings,
          // Visitors can change the food lists, so they are emptied too.
          update: {
            ...plannerSettings,
            avoidedCatalogFoods: { set: [] },
            favoriteCatalogFoods: { set: [] },
          },
        },
      },
    },
  });
  console.log(`Seeded the demo user ${DEMO_USER_EMAIL}.`);
}
