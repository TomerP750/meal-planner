import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { llmThrottler } from './throttling';

const FIRST_IP = '0.0.0.1';
const SECOND_IP = '0.0.0.2';
const demoUser = { id: 'demo-id', email: 'demo@example.com' };
const regularUser = { id: 'user-id', email: 'user@example.com' };

// Requests with the same key share one limit.
function getLimitKey(request: Record<string, unknown>) {
  return llmThrottler.getTracker?.(request, {} as ExecutionContext);
}

describe('llmThrottler', () => {
  it('should count demo visitors separately when their IP addresses differ', () => {
    const firstVisitorKey = getLimitKey({ user: demoUser, ip: FIRST_IP });
    const secondVisitorKey = getLimitKey({ user: demoUser, ip: SECOND_IP });

    expect(firstVisitorKey).not.toBe(secondVisitorKey);
  });

  it('should count a regular user as one when their IP address changes', () => {
    const homeKey = getLimitKey({ user: regularUser, ip: FIRST_IP });
    const mobileKey = getLimitKey({ user: regularUser, ip: SECOND_IP });

    expect(homeKey).toBe(mobileKey);
  });
});
