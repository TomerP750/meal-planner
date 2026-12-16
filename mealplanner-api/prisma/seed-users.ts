// Seeds a development admin account, local test credentials only:
//   email userOne@example.com (stored lowercase, as sign-up does), password 12345678.
//
// Every user gets body measurements and planner settings at sign-up, so this one
// does too, with plain defaults (editable in the app). Safe to run again: the
// account's name, role and password are reset; existing profile rows are kept.
import { PasswordHasher } from '@nestjs/authentication';
import type { PrismaClient } from '../src/generated/prisma/client';

// Sign-in lowercases the email before looking it up, so it is stored lowercase.
export const DEV_ADMIN_EMAIL = 'userOne@example.com'.toLowerCase();

const DEV_ADMIN = {
  firstName: 'User',
  lastName: 'One',
  email: DEV_ADMIN_EMAIL,
  password: '12345678',
} as const;

const DEV_ADMIN_BODY_MEASUREMENTS = {
  heightCm: 175,
  weightKg: 75,
  age: 30,
  equationOption: 'MALE',
  activityLevel: 'MODERATE',
} as const;

// Maintenance targets; 4·135 + 4·332 + 9·70 = 2498 kcal, within 10% of 2500.
const DEV_ADMIN_PLANNER_SETTINGS = {
  goalType: 'MAINTAIN',
  targetKcal: 2500,
  proteinG: 135,
  carbsG: 332,
  fatG: 70,
  mealsPerDay: 4,
  includeSnack: false,
  dietType: 'OMNIVORE',
  varietyStyle: 'VARIETY',
  weeklyBudget: '400.00',
} as const;

export async function seedUsers(prisma: PrismaClient): Promise<void> {
  // Same hasher and default parameters the API uses at sign-up, so sign-in verifies it.
  const passwordHash = await new PasswordHasher().hash(DEV_ADMIN.password);
  // Nothing avoided; a fresh array, since the constant above is read-only.
  const plannerSettings = { ...DEV_ADMIN_PLANNER_SETTINGS, avoidedAllergens: [] };
  const account = {
    firstName: DEV_ADMIN.firstName,
    lastName: DEV_ADMIN.lastName,
    passwordHash,
    avatarUrl: null,
    role: 'ADMIN',
  } as const;

  await prisma.user.upsert({
    where: { email: DEV_ADMIN.email },
    create: {
      ...account,
      email: DEV_ADMIN.email,
      bodyMeasurements: { create: DEV_ADMIN_BODY_MEASUREMENTS },
      plannerSettings: { create: plannerSettings },
    },
    update: {
      ...account,
      bodyMeasurements: { upsert: { create: DEV_ADMIN_BODY_MEASUREMENTS, update: {} } },
      plannerSettings: { upsert: { create: plannerSettings, update: {} } },
    },
  });
  console.log(`Seeded the development admin ${DEV_ADMIN.email}.`);
}
