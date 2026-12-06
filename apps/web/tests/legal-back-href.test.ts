import { expect, test } from "vitest";
import { resolveBackHref } from "../src/legal/back-href.ts";

test("with the ?from=app marker, Back goes to the app URL the app stored before opening the page", () => {
  expect(resolveBackHref("?from=app", "/settings")).toBe("/settings");
  expect(resolveBackHref("?from=app#contents", "/settings?tab=account")).toBe(
    "/settings?tab=account",
  );
});

test("without the marker, Back goes to / even when an app URL is stored", () => {
  expect(resolveBackHref("", "/settings")).toBe("/");
  expect(resolveBackHref("?from=email", "/settings")).toBe("/");
});

test("with the marker but no usable stored URL, Back goes to /", () => {
  expect(resolveBackHref("?from=app", null)).toBe("/");
  expect(resolveBackHref("?from=app", "")).toBe("/");
});

test("a stored URL that leaves the site is ignored", () => {
  expect(resolveBackHref("?from=app", "https://evil.example/")).toBe("/");
  expect(resolveBackHref("?from=app", "//evil.example/")).toBe("/");
  expect(resolveBackHref("?from=app", "/\\evil.example/")).toBe("/");
  expect(resolveBackHref("?from=app", "javascript:alert(1)")).toBe("/");
});
