import { SetMetadata, type ExecutionContext } from '@nestjs/common';
import { hours, normalizeIp, type ThrottlerOptions } from '@nestjs/throttler';
import { DEMO_USER_EMAIL } from '../modules/users/users.constants';

type RequestWithEmail = {
  body?: { email?: unknown; account?: { email?: unknown } };
};
type RequestWithUser = { user?: { id: string; email: string }; ip?: string };

/**
 * The address the request body names, trimmed, lowercased and in Unicode NFC, or `''`.
 * Sign-in sends it as `email`, sign-up as `account.email`.
 */
export function accountEmail(req: RequestWithEmail): string {
  const email = req.body?.email ?? req.body?.account?.email;
  return typeof email === 'string'
    ? email.trim().normalize('NFC').toLowerCase()
    : '';
}

// Each LLM call costs money, so routes that make one are limited per user.
const LLM_REQUESTS_PER_WINDOW = 2;
const LLM_WINDOW_MS = hours(1);
const LLM_RATE_LIMITED = 'llmRateLimited';

/** Marks a route that calls the LLM: at most LLM_REQUESTS_PER_WINDOW per user per hour, per route. */
export const LlmRateLimit = (): MethodDecorator =>
  SetMetadata(LLM_RATE_LIMITED, true);

function isLlmRateLimited(context: ExecutionContext): boolean {
  return Reflect.getMetadata(LLM_RATE_LIMITED, context.getHandler()) === true;
}

// The signed-in user, or the IP address when the route has no user. Demo visitors all share
// one user, so they count by IP address too: one visitor can't use up the limit of the others.
function userOrIpTracker({ user, ip }: RequestWithUser): string {
  const hasOwnAccount = user && user.email !== DEMO_USER_EMAIL;
  return hasOwnAccount ? `user:${user.id}` : `ip:${normalizeIp(ip ?? '')}`;
}

/** The `llm` throttler: applies only to routes marked with @LlmRateLimit(). */
export const llmThrottler: ThrottlerOptions = {
  name: 'llm',
  ttl: LLM_WINDOW_MS,
  limit: LLM_REQUESTS_PER_WINDOW,
  skipIf: (context) => !isLlmRateLimited(context),
  getTracker: (req) => userOrIpTracker(req as RequestWithUser),
};
