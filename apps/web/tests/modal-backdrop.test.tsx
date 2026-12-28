import { designTokens, designTokensCss } from "@streetthai/ui";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { Sheet, SheetContent, SheetTitle } from "../src/components/ui/sheet.tsx";
import { SignInFailedDialog } from "../src/features/account/sign-in-dialog.tsx";
import { NewsPopup } from "../src/features/paywall/news-popup.tsx";
import globalCss from "../src/styles.css?inline";
import { rgb } from "./screen-checks.ts";

const unmounts: (() => void)[] = [];

const modals = [
  {
    name: "a sheet",
    modal: (
      <Sheet open>
        <SheetContent>
          <SheetTitle>More</SheetTitle>
        </SheetContent>
      </Sheet>
    ),
  },
  { name: "the sign-in dialog", modal: <SignInFailedDialog open onOpenChange={() => {}} /> },
  {
    name: "the news after a checkout",
    modal: (
      <NewsPopup open title="Your Thailand Pass is on" action="Done" onAction={() => {}}>
        <p>Everything is open.</p>
      </NewsPopup>
    ),
  },
];

beforeAll(async () => {
  await page.viewport(1280, 800);
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

afterEach(async () => {
  for (const unmount of unmounts.splice(0)) {
    unmount();
  }
  await emulate({});
});

test.each(modals)("$name blurs the page behind it", async ({ modal }) => {
  mount(modal);

  await expect.element(page.getByRole("dialog")).toBeVisible();

  const backdrop = backdropStyle();
  expect(backdrop.backdropFilter).toBe("blur(12px)");
  expect(backdrop.backgroundColor).toBe(rgb(designTokens.light.color.overlay));
  expect(backdrop.transitionProperty).toBe("opacity");
});

test.each(modals)("$name only tints the page under reduced transparency", async ({ modal }) => {
  await emulate({ transparency: "reduce" });
  mount(modal);

  await expect.element(page.getByRole("dialog")).toBeVisible();

  const backdrop = backdropStyle();
  expect(backdrop.backdropFilter).toBe("none");
  expect(backdrop.backgroundColor).toBe(rgb(designTokens.light.color.overlay));
});

test("a dialog that mounts open still fades in together with its backdrop", async () => {
  await emulate({ motion: "no-preference" });
  const faded = new Set<string | null>();
  const note = ({ target, propertyName }: TransitionEvent) => {
    if (target instanceof HTMLElement && propertyName === "opacity") {
      faded.add(target.getAttribute("data-slot") ?? target.getAttribute("role"));
    }
  };
  document.addEventListener("transitionrun", note);
  unmounts.push(() => document.removeEventListener("transitionrun", note));

  mount(<SignInFailedDialog open onOpenChange={() => {}} />);

  await expect.poll(() => [...faded].toSorted()).toEqual(["dialog", "modal-backdrop"]);
});

test("a dialog inside a dialog adds no second blur", async () => {
  mount(
    <Sheet open>
      <SheetContent>
        <SheetTitle>More</SheetTitle>
        <SignInFailedDialog open onOpenChange={() => {}} />
      </SheetContent>
    </Sheet>,
  );

  await expect.poll(() => document.querySelectorAll('[role="dialog"]').length).toBe(2);
  expect(document.querySelectorAll('[data-slot="modal-backdrop"]')).toHaveLength(1);
});

function mount(element: React.ReactNode): void {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(element);
  unmounts.push(() => {
    root.unmount();
    container.remove();
  });
}

function backdropStyle(): CSSStyleDeclaration {
  const [backdrop, ...others] = document.querySelectorAll('[data-slot="modal-backdrop"]');
  if (backdrop === undefined) throw new Error("The modal has no backdrop");
  expect(others).toEqual([]);
  return getComputedStyle(backdrop);
}

type Preference = "reduce" | "no-preference";

interface Preferences {
  motion?: Preference;
  transparency?: Preference;
}

async function emulate({
  motion = "reduce",
  transparency = "no-preference",
}: Preferences): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-reduced-motion", value: motion },
      { name: "prefers-reduced-transparency", value: transparency },
    ],
  });
}
