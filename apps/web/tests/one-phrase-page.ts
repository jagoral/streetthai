import { page } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";

/** The address of a phrase in the three places. */
export function phrase(id: string): string {
  return where.phrase.replace("$id", id);
}

export function key(name: string) {
  return page.getByRole("button", { name, exact: true });
}

/** A row under the answers that leads to what belongs to the phrase. */
export function rowTo(name: string | RegExp) {
  return page.getByRole("link", { name });
}

export function wayBack(name: string) {
  return page.getByRole("link", { name: `Back to ${name}`, exact: true });
}
