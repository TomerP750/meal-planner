import { Injectable, NotImplementedException } from '@nestjs/common';
import type { BudgetDto } from './budget.schemas';
import { BudgetRepository } from './budget.repository';

// The budget is created at sign-up (UsersRepository.create), one per user, so there is no create here.
@Injectable()
export class BudgetService {
  constructor(private readonly budgetRepository: BudgetRepository) {}

  /** Returns the user's weekly budget. 404 if the user has none. */
  async getByUserId(userId: string): Promise<BudgetDto> {
    throw new NotImplementedException();
  }

  /** Replaces the user's weekly amount and returns the updated budget. 404 if the user has none. */
  async update(userId: string, data: BudgetDto): Promise<BudgetDto> {
    throw new NotImplementedException();
  }
}
