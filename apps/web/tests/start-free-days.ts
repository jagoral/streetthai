import { page } from "vitest/browser";
import { pressButton } from "./screen-checks.ts";

/** Goes from the offer to Paddle's form, with the tick that everybody has to give. */
export async function startFreeDays(): Promise<void> {
  await pressButton(page.getByRole("button", { name: "Try free for 7 days" }));
  await pressButton(page.getByRole("checkbox"));
  await pressButton(page.getByRole("button", { name: "Go on to the card" }));
}
