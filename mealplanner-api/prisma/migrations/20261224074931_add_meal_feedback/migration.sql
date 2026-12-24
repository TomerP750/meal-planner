-- CreateEnum
CREATE TYPE "MealRating" AS ENUM ('LIKE', 'DISLIKE');

-- CreateTable
CREATE TABLE "meal_feedback" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "meal_name" VARCHAR(100) NOT NULL,
    "rating" "MealRating" NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meal_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "meal_feedback_user_id_meal_name_key" ON "meal_feedback"("user_id", "meal_name");

-- AddForeignKey
ALTER TABLE "meal_feedback" ADD CONSTRAINT "meal_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
