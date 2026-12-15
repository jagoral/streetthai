import { expect, test } from "vitest";
import { cn } from "../src/lib/utils.ts";

test("cn drops falsy classes and lets a later Tailwind class override an earlier one", () => {
  expect(cn("p-4 bg-primary", false, undefined, { "text-ui-sm": true }, "p-2")).toBe(
    "bg-primary text-ui-sm p-2",
  );
});

test("cn keeps a design-token font size next to a text colour and merges two sizes", () => {
  expect(cn("text-ui-sm text-secondary-foreground")).toBe("text-ui-sm text-secondary-foreground");
  expect(cn("text-sound-lg", "text-tone-low")).toBe("text-sound-lg text-tone-low");
  expect(cn("text-thai-xl text-card-foreground")).toBe("text-thai-xl text-card-foreground");
  expect(cn("text-ui-sm", "text-ui-md")).toBe("text-ui-md");
});

test("cn merges conflicting semantic color utilities", () => {
  expect(cn("bg-tone-playing text-tone-low", "text-tone-rising")).toBe(
    "bg-tone-playing text-tone-rising",
  );
});
