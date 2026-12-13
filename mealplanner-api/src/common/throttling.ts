type RequestWithEmail = { body?: { email?: unknown; account?: { email?: unknown } } };

/**
 * The address the request body names, trimmed, lowercased and in Unicode NFC, or `''`.
 * Sign-in sends it as `email`, sign-up as `account.email`.
 */
export function accountEmail(req: RequestWithEmail): string {
  const email = req.body?.email ?? req.body?.account?.email;
  return typeof email === 'string' ? email.trim().normalize('NFC').toLowerCase() : '';
}
