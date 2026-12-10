import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Opens a route (or a whole controller) to requests without a token.
 * AuthGuard runs globally, so every route is protected unless marked with this.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
