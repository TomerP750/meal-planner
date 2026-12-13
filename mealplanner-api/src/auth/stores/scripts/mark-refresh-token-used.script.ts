// Sets usedAt only if the token exists and isn't used yet, in one atomic step.
// Of two requests with the same token, exactly one gets 1; the other is a reuse (a stolen token).
// KEYS[1]: the token key. ARGV[1]: usedAt in epoch ms. Returns 1 if this call marked it, else 0.
export const MARK_REFRESH_TOKEN_USED_SCRIPT = `
  if redis.call('EXISTS', KEYS[1]) == 0 then
    return 0
  end
  return redis.call('HSETNX', KEYS[1], 'usedAt', ARGV[1])
`;
