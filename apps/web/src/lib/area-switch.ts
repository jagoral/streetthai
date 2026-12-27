/** Whether an area has an owner, so that another account gets its own. */
export const hasOwnedAreas: boolean = true;

/**
 * Whether progress is exchanged with the account, and a sign-out leaves an empty area. It needs `hasOwnedAreas`. ADR-0008,
 * "The way back is to repair", says what switching it off means.
 */
export const hasExchange: boolean = true;
