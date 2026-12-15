import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import { budgetSchema, type BudgetDto } from './budget.schemas';
import { BudgetService } from './budget.service';

// One budget per user, so routes take no id: the user comes from the session.
@Controller('api/planner/budget')
export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  @Get()
  getMine(@CurrentUserId() userId: string): Promise<BudgetDto> {
    return this.budgetService.getByUserId(userId);
  }

  @Patch()
  update(
    @CurrentUserId() userId: string,
    @Body({ schema: budgetSchema }) body: BudgetDto,
  ): Promise<BudgetDto> {
    return this.budgetService.update(userId, body);
  }
}
