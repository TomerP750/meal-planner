-- CreateEnum
CREATE TYPE "MealPlanStatus" AS ENUM ('SUCCESSFUL', 'BEST_EFFORT');

-- CreateTable
CREATE TABLE "meal_plans" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "week_start_date" DATE NOT NULL,
    "status" "MealPlanStatus" NOT NULL,
    "saved_at" TIMESTAMP(3),
    "goal_type" "GoalType" NOT NULL,
    "target_kcal" DOUBLE PRECISION NOT NULL,
    "protein_g" DOUBLE PRECISION NOT NULL,
    "carbs_g" DOUBLE PRECISION NOT NULL,
    "fat_g" DOUBLE PRECISION NOT NULL,
    "weekly_budget" DECIMAL(10,2) NOT NULL,
    "meals_per_day" INTEGER NOT NULL,
    "include_snack" BOOLEAN NOT NULL,
    "diet_type" "DietType" NOT NULL,
    "variety_style" "VarietyStyle" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meal_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planned_meal_items" (
    "id" UUID NOT NULL,
    "planned_meal_id" UUID NOT NULL,
    "catalog_food_id" UUID,
    "name" VARCHAR(100) NOT NULL,
    "category" "FoodCategory" NOT NULL,
    "basis" "NutritionBasis" NOT NULL,
    "kcal" DOUBLE PRECISION NOT NULL,
    "protein_g" DOUBLE PRECISION NOT NULL,
    "carbs_g" DOUBLE PRECISION NOT NULL,
    "fat_g" DOUBLE PRECISION NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "price_quantity" DOUBLE PRECISION NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "planned_meal_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planned_meals" (
    "id" UUID NOT NULL,
    "meal_plan_id" UUID NOT NULL,
    "day_index" INTEGER NOT NULL,
    "slot" "MealSlot" NOT NULL,
    "name" VARCHAR(100),
    "preparation_steps" TEXT[],

    CONSTRAINT "planned_meals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "meal_plans_user_id_week_start_date_key" ON "meal_plans"("user_id", "week_start_date");

-- CreateIndex
CREATE INDEX "planned_meal_items_planned_meal_id_idx" ON "planned_meal_items"("planned_meal_id");

-- CreateIndex
CREATE UNIQUE INDEX "planned_meals_meal_plan_id_day_index_slot_key" ON "planned_meals"("meal_plan_id", "day_index", "slot");

-- AddForeignKey
ALTER TABLE "meal_plans" ADD CONSTRAINT "meal_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planned_meal_items" ADD CONSTRAINT "planned_meal_items_planned_meal_id_fkey" FOREIGN KEY ("planned_meal_id") REFERENCES "planned_meals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planned_meal_items" ADD CONSTRAINT "planned_meal_items_catalog_food_id_fkey" FOREIGN KEY ("catalog_food_id") REFERENCES "catalog_foods"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planned_meals" ADD CONSTRAINT "planned_meals_meal_plan_id_fkey" FOREIGN KEY ("meal_plan_id") REFERENCES "meal_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
