/** Whether an area has an owner, so that another account gets its own. A sign-out empties nothing yet. */
export const hasOwnedAreas: boolean = false;

/**
 * Whether progress is exchanged with the account, and a sign-out leaves an empty area. It needs `hasOwnedAreas`, and goes
 * on in a later release than that: ADR-0008, "The switch goes on in two releases".
 */
export const hasExchange: boolean = false;
