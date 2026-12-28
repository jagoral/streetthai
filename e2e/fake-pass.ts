import type { Page } from "@playwright/test";

/**
 * Signs a Learner in on a page, with a fake API that says they have an active Thailand Pass and an account without
 * progress. The server of these tests has no database that knows them.
 */
export async function signInWithPass(page: Page): Promise<void> {
  const session = {
    learnerId: "00000000-0000-4000-8000-000000000001",
    email: "learner@example.com",
    token: "token-1",
  };
  await page.addInitScript(
    (stored) => localStorage.setItem("streetthai.session.v1", JSON.stringify(stored)),
    session,
  );
  await page.route("**/api/v1/learner/progress", (route) =>
    route.fulfill({ json: { version: 0, entries: [], others: [], refused: 0, isFull: false } }),
  );
  await page.route("**/api/v1/learner/entitlement", (route) =>
    route.fulfill({ json: paidMonth(new Date(Date.now() + 20 * dayMs).toISOString()) }),
  );
}

function paidMonth(endsAt: string) {
  return {
    status: "subscription",
    expiresAt: endsAt,
    passEndedAt: null,
    checkedAt: new Date().toISOString(),
    subscriptionActive: true,
    offlineAllowanceDays: 7,
    pass: { phase: "paid", endsAt, isCancelled: false },
    freeDays: 0,
  };
}

const dayMs = 86_400_000;
