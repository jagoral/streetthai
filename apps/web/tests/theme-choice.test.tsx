import { designTokens } from "@streetthai/ui";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ThemeProvider } from "../src/components/theme-provider.tsx";
import { ThemeChoice } from "../src/features/settings/theme-choice.tsx";
import { mountScreen, useRidePage } from "./ball-ride-harness.tsx";

const storageKey = "theme-choice-test";

useRidePage();

beforeEach(clearTheme);
afterEach(clearTheme);

test("the theme follows the device until the Learner picks one, and can follow it again", async () => {
  const device = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  mountChoice();
  await expect.element(option("Same as this phone")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(barColor).toBe(designTokens[device].color.background);

  await option("Dark").click();
  await expect.element(option("Dark")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(painted).toBe("dark");
  expect(localStorage.getItem(storageKey)).toBe("dark");
  expect(barColor()).toBe(designTokens.dark.color.background);

  await option("Light").click();
  await expect.poll(painted).toBe("light");
  expect(barColor()).toBe(designTokens.light.color.background);

  await option("Same as this phone").click();
  await expect.poll(painted).toBe(device);
  expect(barColor()).toBe(designTokens[device].color.background);
  expect(localStorage.getItem(storageKey)).toBe("system");
});

test("a theme picked before is still chosen, and the keyboard changes it", async () => {
  localStorage.setItem(storageKey, "dark");
  mountChoice();
  await expect.element(option("Dark")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(barColor).toBe(designTokens.dark.color.background);

  const dark = option("Dark").element();
  if (dark instanceof HTMLElement) dark.focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(option("Light")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(painted).toBe("light");
});

test("in a narrow list the row keeps its height, whatever is chosen", async () => {
  mountChoice(234);
  await expect.element(option("Same as this phone")).toHaveAttribute("aria-pressed", "true");
  const before = place();
  for (const name of ["Light", "Dark"]) {
    await option(name).click();
    await expect.element(option(name)).toHaveAttribute("aria-pressed", "true");
    expect(place()).toEqual(before);
  }
});

test("the keyboard focus has a solid ring, and with reduced motion no icon moves", async () => {
  mountChoice();
  await option("Dark").click();
  await expect.element(option("Dark")).toHaveAttribute("aria-pressed", "true");
  expect(group().element().getAnimations({ subtree: true })).toEqual([]);
  const dark = option("Dark").element();
  if (dark instanceof HTMLElement) dark.focus();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(option("Same as this phone")).toHaveFocus();
  const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(
    option("Same as this phone").element(),
  );
  expect([outlineStyle, outlineWidth]).toEqual(["solid", "2px"]);
  expect(outlineColor).not.toMatch(/\/|rgba/);
});

function mountChoice(width?: number): void {
  mountScreen(() => (
    <ThemeProvider storageKey={storageKey}>
      <div style={{ width }}>
        <ThemeChoice device="phone" className="text-ui-lead" detailClassName="" />
      </div>
    </ThemeProvider>
  ));
}

/** Where the switch stands, and how tall its row is. */
function place() {
  const element = group().element();
  return { top: element.getBoundingClientRect().top, row: element.parentElement?.offsetHeight };
}

function group() {
  return page.getByRole("group", { name: "Theme" });
}

function option(name: string) {
  return group().getByRole("button", { name, exact: true });
}

function painted(): string {
  return document.documentElement.style.colorScheme;
}

/** The colour that stands before the ones for the device, and so wins over them. */
function barColor(): string | undefined {
  return document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])')?.content;
}

function clearTheme(): void {
  localStorage.removeItem(storageKey);
  document.querySelector('meta[name="theme-color"]:not([media])')?.remove();
  document.documentElement.classList.remove("light", "dark");
  document.documentElement.style.colorScheme = "";
}
