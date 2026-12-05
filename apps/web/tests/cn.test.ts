import { expect, test } from "vitest";
import { cn } from "../src/lib/utils.ts";

test("cn drops falsy classes and lets a later Tailwind class override an earlier one", () => {
  expect(cn("p-4 bg-primary", false, undefined, { "text-ui-sm": true }, "p-2")).toBe(
    "bg-primary text-ui-sm p-2",
  );
});

test("cn merges conflicting semantic color utilities", () => {
  expect(cn("bg-tone-low text-tone-low-foreground", "bg-tone-rising")).toBe(
    "text-tone-low-foreground bg-tone-rising",
  );
});
