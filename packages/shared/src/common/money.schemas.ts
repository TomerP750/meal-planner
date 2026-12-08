import { z } from 'zod';

// Money travels as a decimal string ("350" or "350.50") so no precision is
// lost; it maps to Prisma Decimal(10, 2), so at most 8 digits before the point.
export const moneySchema = z
  .string()
  .trim()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, {
    error: 'Enter an amount like 350 or 350.50',
  })
  .refine((value) => Number(value) > 0, {
    error: 'Amount must be more than 0',
  });
