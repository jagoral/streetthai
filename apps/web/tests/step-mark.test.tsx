import { beforeEach, expect, onTestFinished, test } from "vitest";
import { placeScript } from "../src/features/build-up/step-mark.tsx";

beforeEach(() => {
  const { href } = location;
  onTestFinished(() => {
    history.replaceState(null, "", href);
    delete document.documentElement.dataset["step"];
  });
});

test.for([
  ["#2", true],
  ["#5", true],
  ["#12", true],
  ["", false],
  ["#1", false],
  ["#words", false],
] as const)("the page of the server at “%s” hides its first step: %s", ([hash, isHidden]) => {
  open(hash);
  expect(document.documentElement.dataset["step"] !== undefined).toBe(isHidden);
});

test("when a script of the app does not load, the first step shows after all", () => {
  open("#3");
  const script = document.createElement("script");
  document.head.append(script);
  script.dispatchEvent(new Event("error"));
  script.remove();
  expect(document.documentElement.dataset["step"]).toBeUndefined();
});

function open(hash: string): void {
  history.replaceState(null, "", hash === "" ? location.pathname : hash);
  const script = document.createElement("script");
  script.textContent = placeScript;
  document.head.append(script);
  script.remove();
}
