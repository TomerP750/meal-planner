import { describe, expect, it } from '@jest/globals';
import { weekStartDateParamSchema } from './meal-plans.schemas';

describe('weekStartDateParamSchema', () => {
  it('accepts an ISO date that falls on a Sunday', () => {
    expect(weekStartDateParamSchema.safeParse('2026-12-20').success).toBe(true);
  });

  it('rejects a date that is not a Sunday', () => {
    expect(weekStartDateParamSchema.safeParse('2026-12-21').success).toBe(false);
  });

  it('rejects a date that does not exist on the calendar', () => {
    expect(weekStartDateParamSchema.safeParse('2026-02-30').success).toBe(false);
  });

  it('rejects a value that is not in YYYY-MM-DD form', () => {
    expect(weekStartDateParamSchema.safeParse('20-12-2026').success).toBe(false);
  });
});
