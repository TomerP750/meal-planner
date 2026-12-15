import { Injectable, NotImplementedException } from '@nestjs/common';
import type { Budget } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { BudgetDto } from './budget.schemas';

@Injectable()
export class BudgetRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string): Promise<Budget | null> {
    throw new NotImplementedException();
  }

  updateByUserId(userId: string, data: BudgetDto): Promise<Budget> {
    throw new NotImplementedException();
  }
}
