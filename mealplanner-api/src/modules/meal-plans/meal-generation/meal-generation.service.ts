import {
  addDaysToIsoDate,
  canGenerateWeek,
  utcDateToIsoDate,
} from '@mealplanner/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { MealPlanEntity, MealPlansRepository } from '../meal-plans.repository';
import type { MealPlanDto, SwapMealDto } from '../meal-plans.schemas';
import { MealPlansService } from '../meal-plans.service';
import type { MealRef } from '../meal-plans.types';
import { MealSwapper } from './meal-swapper';
import { WeekGenerator } from './week-generator';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const CONSUMED_MEAL_SWAP_MESSAGE = 'A meal marked as eaten cannot be swapped';
const PAST_MEAL_SWAP_MESSAGE = 'A meal from a past day cannot be swapped';
const WRONG_USER_DATE_MESSAGE =
  "Your device's date looks wrong. Check it and try again";
const WEEK_ALREADY_PLANNED_MESSAGE =
  'This week already has a meal plan; regenerate it instead';
const WEEK_NOT_OPEN_MESSAGE =
  'You can only generate a plan for the current week or the next one';

type SwapMealInput = MealRef & SwapMealDto;

@Injectable()
export class MealGenerationService {
  constructor(
    private readonly mealPlansRepository: MealPlansRepository,
    private readonly mealPlansService: MealPlansService,
    private readonly weekGenerator: WeekGenerator,
    private readonly mealSwapper: MealSwapper,
  ) {}

  async generatePlan(
    userId: string,
    weekStartDate: string,
  ): Promise<MealPlanDto> {
    assertWeekCanBeGenerated(weekStartDate);
    const existingPlan = await this.mealPlansRepository.findByWeekForUser(
      userId,
      weekStartDate,
    );
    if (existingPlan) {
      throw new ConflictException(WEEK_ALREADY_PLANNED_MESSAGE);
    }

    const weekPlan = await this.weekGenerator.generateWeekPlan(userId);
    const plan: MealPlanEntity = await this.mealPlansRepository.create({
      ...weekPlan,
      weekStartDate,
    });
    return this.mealPlansService.buildMealPlanDto(plan);
  }

  async regeneratePlan(
    userId: string,
    mealPlanId: string,
  ): Promise<MealPlanDto> {
    const plan = await this.mealPlansRepository.findByIdForUser(
      mealPlanId,
      userId,
    );
    if (!plan) {
      throw new NotFoundException(MEAL_PLAN_NOT_FOUND_MESSAGE);
    }

    const weekPlan = await this.weekGenerator.generateWeekPlan(userId, plan);
    const regeneratedPlan = await this.mealPlansRepository.replaceMeals(
      plan.id,
      weekPlan,
    );
    return this.mealPlansService.buildMealPlanDto(regeneratedPlan);
  }

  async swapMeal({
    userId,
    mealPlanId,
    mealId,
    today,
  }: SwapMealInput): Promise<MealPlanDto> {
    assertUserDateIsPossible(today);
    const plan = await this.mealPlansRepository.findByIdForUser(
      mealPlanId,
      userId,
    );
    const meal = plan?.plannedMeals.find(({ id }) => id === mealId);
    if (!plan || !meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    if (meal.isConsumed) {
      throw new ConflictException(CONSUMED_MEAL_SWAP_MESSAGE);
    }
    const mealDate = addDaysToIsoDate(plan.weekStartDate, meal.dayIndex);
    if (mealDate < today) {
      throw new UnprocessableEntityException(PAST_MEAL_SWAP_MESSAGE);
    }

    const newMeal = await this.mealSwapper.generateNewMeal(plan, meal);
    const swappedPlan = await this.mealPlansRepository.replaceMeal({
      mealPlanId: plan.id,
      mealId: meal.id,
      meal: newMeal,
    });

    // The user can tick "eaten" while the LLM is answering.
    if (!swappedPlan) {
      throw new ConflictException(CONSUMED_MEAL_SWAP_MESSAGE);
    }
    return this.mealPlansService.buildMealPlanDto(swappedPlan);
  }
}

// A time zone moves the user's date by at most a day from the server's UTC date.
function assertUserDateIsPossible(userToday: string): void {
  const serverToday = utcDateToIsoDate(new Date());
  const yesterday = addDaysToIsoDate(serverToday, -1);
  const tomorrow = addDaysToIsoDate(serverToday, 1);
  if (userToday < yesterday || userToday > tomorrow) {
    throw new UnprocessableEntityException(WRONG_USER_DATE_MESSAGE);
  }
}

// The user's local date can be a day before or after the server's UTC date, so both are accepted.
function assertWeekCanBeGenerated(weekStartDate: string): void {
  const serverToday = utcDateToIsoDate(new Date());
  const yesterday = addDaysToIsoDate(serverToday, -1);
  const tomorrow = addDaysToIsoDate(serverToday, 1);
  const isWeekOpen =
    canGenerateWeek(weekStartDate, yesterday) ||
    canGenerateWeek(weekStartDate, tomorrow);
  if (!isWeekOpen) {
    throw new UnprocessableEntityException(WEEK_NOT_OPEN_MESSAGE);
  }
}
