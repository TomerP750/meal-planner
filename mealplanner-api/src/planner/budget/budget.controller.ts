import { Controller } from '@nestjs/common';
import { BudgetService } from './budget.service';

@Controller('planner/budget')
export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}
}
