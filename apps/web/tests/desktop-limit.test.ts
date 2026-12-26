import { designTokensCss } from "@streetthai/ui";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("a larger browser font never turns a laptop into a phone, because no desktop limit is in rem", () => {
  expect(styles).toContain("--breakpoint-lg: 1024px;");
  expect(`${styles}${designTokensCss}`).not.toMatch(/width\s*[<>]=?\s*64rem/);
});
