import { describe, expect, it } from 'vitest';
import { weekStartDateParamSchema } from './meal-plans.schemas';

describe('weekStartDateParamSchema', () => {
  it('should accept an ISO date when it falls on a Sunday', () => {
    expect(weekStartDateParamSchema.safeParse('2026-12-20').success).toBe(true);
  });

  it('should reject a date when it is not a Sunday', () => {
    expect(weekStartDateParamSchema.safeParse('2026-12-21').success).toBe(
      false,
    );
  });

  it('should reject a date when it does not exist on the calendar', () => {
    expect(weekStartDateParamSchema.safeParse('2026-02-30').success).toBe(
      false,
    );
  });

  it('should reject a value when it is not in YYYY-MM-DD form', () => {
    expect(weekStartDateParamSchema.safeParse('20-12-2026').success).toBe(
      false,
    );
  });
});
