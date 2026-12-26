import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "../src/components/ui/button.tsx";
import { StageChoice, StageSlower, politeOptions } from "../src/stage/stage-controls.tsx";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { ringContrast, settle } from "./screen-checks.ts";

const names = ["Slower", "kráp", "Save"];

useRidePage([1024, 768]);

test.each(["light", "dark"])(
  "in the %s theme the ring of the keyboard focus stands out from the page",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    mountControls();
    for (const name of names) {
      const control = page.getByRole("button", { name, exact: true });
      await expect.element(control).toBeVisible();
      await userEvent.tab();
      await expect.element(control).toHaveFocus();
      await settle(control.element());
      expect(ringContrast(control.element())).toBeGreaterThanOrEqual(3);
    }
  },
);

test("a click brings no ring", async () => {
  mountControls();
  for (const name of names) {
    const control = page.getByRole("button", { name, exact: true });
    await control.click();
    await settle(control.element());
    expect(ringContrast(control.element())).toBe(0);
  }
});

function mountControls(): void {
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: () => (
          <main className="flex h-dvh items-center gap-6 bg-background p-10 text-foreground">
            <StageSlower slower={false} onSlowerChange={() => {}} />
            <StageChoice
              label="Polite word"
              options={politeOptions}
              chosen="male"
              onChoose={() => {}}
              sound
            />
            <Button>Save</Button>
          </main>
        ),
      },
    ],
  });
}
