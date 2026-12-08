-- CreateEnum
CREATE TYPE "ActivityLevel" AS ENUM ('SEDENTARY', 'LIGHT', 'MODERATE', 'ACTIVE', 'VERY_ACTIVE');

-- CreateEnum
CREATE TYPE "EquationOption" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "FoodCategory" AS ENUM ('PROTEIN', 'CARBOHYDRATE', 'DAIRY', 'FAT', 'FRUIT_VEGETABLE', 'OTHER');

-- CreateEnum
CREATE TYPE "NutritionBasis" AS ENUM ('PER_100G', 'PER_UNIT');

-- CreateEnum
CREATE TYPE "MealSlot" AS ENUM ('BREAKFAST', 'MAIN_MEAL', 'SNACK');

-- CreateEnum
CREATE TYPE "GoalType" AS ENUM ('LOSE_FAT', 'MAINTAIN', 'GAIN_MUSCLE');

-- CreateEnum
CREATE TYPE "MacroEmphasis" AS ENUM ('BALANCED', 'HIGH_PROTEIN', 'HIGH_CARB', 'HIGH_FAT');

-- CreateEnum
CREATE TYPE "DietType" AS ENUM ('OMNIVORE', 'VEGETARIAN', 'VEGAN', 'PESCATARIAN');

-- CreateEnum
CREATE TYPE "VarietyStyle" AS ENUM ('MEAL_PREP', 'VARIETY');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateTable
CREATE TABLE "body_measurements" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "height_cm" DOUBLE PRECISION NOT NULL,
    "weight_kg" DOUBLE PRECISION NOT NULL,
    "age" INTEGER NOT NULL,
    "equation_option" "EquationOption" NOT NULL,
    "activity_level" "ActivityLevel" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "body_measurements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budgets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "weekly_amount" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "budgets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_references" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "category" "FoodCategory" NOT NULL,
    "basis" "NutritionBasis" NOT NULL,
    "kcal" DOUBLE PRECISION NOT NULL,
    "protein_g" DOUBLE PRECISION NOT NULL,
    "carbs_g" DOUBLE PRECISION NOT NULL,
    "fat_g" DOUBLE PRECISION NOT NULL,
    "slots" "MealSlot"[],
    "diet_types" "DietType"[],
    "portion_step" DOUBLE PRECISION NOT NULL,
    "min_portion" DOUBLE PRECISION NOT NULL,
    "max_portion" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "food_references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_foods" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "food_reference_id" UUID,
    "name" VARCHAR(100) NOT NULL,
    "category" "FoodCategory" NOT NULL,
    "basis" "NutritionBasis" NOT NULL,
    "kcal" DOUBLE PRECISION NOT NULL,
    "protein_g" DOUBLE PRECISION NOT NULL,
    "carbs_g" DOUBLE PRECISION NOT NULL,
    "fat_g" DOUBLE PRECISION NOT NULL,
    "slots" "MealSlot"[],
    "diet_types" "DietType"[],
    "portion_step" DOUBLE PRECISION NOT NULL,
    "min_portion" DOUBLE PRECISION NOT NULL,
    "max_portion" DOUBLE PRECISION NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "price_quantity" DOUBLE PRECISION NOT NULL,
    "price_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_foods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nutrition_targets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "goal_type" "GoalType" NOT NULL,
    "target_kcal" DOUBLE PRECISION NOT NULL,
    "protein_g" DOUBLE PRECISION NOT NULL,
    "carbs_g" DOUBLE PRECISION NOT NULL,
    "fat_g" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nutrition_targets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planner_settings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "meals_per_day" INTEGER NOT NULL,
    "include_snack" BOOLEAN NOT NULL,
    "meal_emphases" "MacroEmphasis"[],
    "diet_type" "DietType" NOT NULL,
    "variety_style" "VarietyStyle" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planner_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "first_name" VARCHAR(50) NOT NULL,
    "last_name" VARCHAR(50) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "avatar_url" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "body_measurements_user_id_key" ON "body_measurements"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "budgets_user_id_key" ON "budgets"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "food_references_name_key" ON "food_references"("name");

-- CreateIndex
CREATE INDEX "user_foods_user_id_idx" ON "user_foods"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_foods_user_id_food_reference_id_key" ON "user_foods"("user_id", "food_reference_id");

-- CreateIndex
CREATE UNIQUE INDEX "nutrition_targets_user_id_key" ON "nutrition_targets"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "planner_settings_user_id_key" ON "planner_settings"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- AddForeignKey
ALTER TABLE "body_measurements" ADD CONSTRAINT "body_measurements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_foods" ADD CONSTRAINT "user_foods_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_foods" ADD CONSTRAINT "user_foods_food_reference_id_fkey" FOREIGN KEY ("food_reference_id") REFERENCES "food_references"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nutrition_targets" ADD CONSTRAINT "nutrition_targets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_settings" ADD CONSTRAINT "planner_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
