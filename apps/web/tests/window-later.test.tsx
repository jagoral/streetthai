import { designTokensCss } from "@streetthai/ui";
import { useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ErrorFallback } from "../src/components/error-fallback.tsx";
import { GoodToKnowSheet } from "../src/features/phrases/good-to-know-sheet.tsx";
import { laterCode, WindowLater, type LaterCode } from "../src/components/window-later.tsx";
import globalCss from "../src/styles.css?inline";
import { note } from "./good-to-know-library.ts";

type Sheet = typeof GoodToKnowSheet;

const button = page.getByRole("button", { name: "Open" });
const sheet = page.getByRole("dialog", { name: note.title });

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

test("a tap before the window has loaded opens it once it is there, and Close gives the focus back", async () => {
  const { code, arrive } = slowCode();
  render(<Opener code={code} />);
  await button.click();
  await expect.element(button).toHaveAttribute("aria-busy", "true");
  await expect.element(sheet).not.toBeInTheDocument();
  arrive();
  await expect.element(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(button).toHaveFocus();
});

test("a window that arrives while the button has the focus leaves it there, and Enter opens it", async () => {
  const { code, arrive } = slowCode();
  render(<Opener code={code} />);
  await expect.element(button).toBeVisible();
  const before = button.element();
  await userEvent.keyboard("{Tab}");
  await expect.element(button).toHaveFocus();
  arrive();
  await expect.poll(() => code.loaded()).toBeDefined();
  expect(document.activeElement).toBe(before);
  await userEvent.keyboard("{Enter}");
  await expect.element(sheet).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(button).toHaveFocus();
});

test("a window that arrives untouched opens nothing by itself", async () => {
  const { code, arrive } = slowCode();
  render(<Opener code={code} />);
  await expect.element(button).toHaveAttribute("aria-expanded", "false");
  arrive();
  await expect.element(button).toHaveAttribute("data-base-ui-click-trigger");
  await expect.element(sheet).not.toBeInTheDocument();
  await button.click();
  await expect.element(sheet).toBeVisible();
});

test("a window that cannot load says nothing until a tap asks for it, and then the page shows its error", async () => {
  let asked = 0;
  const code = laterCode<Sheet>(async () => {
    asked += 1;
    throw new Error("gone");
  });
  render(<Opener code={code} />);
  await expect.poll(() => asked).toBe(1);
  await expect.element(button).toBeVisible();
  await button.click();
  await expect.element(page.getByText("the error page")).toBeVisible();
  expect(asked).toBe(2);
});

test("a button that is hidden, as in the layout for the other width, loads nothing", async () => {
  let asked = 0;
  const code = laterCode<Sheet>(async () => {
    asked += 1;
    return GoodToKnowSheet;
  });
  render(
    <>
      <div hidden>
        <Opener code={code} />
      </div>
      <p>shown</p>
    </>,
  );
  await expect.element(page.getByText("shown")).toBeVisible();
  await expect.element(page.getByText("ready")).toBeInTheDocument();
  expect(asked).toBe(0);
});

interface OpenerProps {
  code: LaterCode<Sheet>;
}

function Opener({ code }: OpenerProps) {
  const [open, setOpen] = useState(false);
  return (
    <ErrorFallback fallback={<p>the error page</p>}>
      <WindowLater
        code={code}
        open={open}
        onOpenChange={setOpen}
        trigger={<button type="button">Open</button>}
      >
        {(Window, shown) => <Window note={note} {...shown} />}
      </WindowLater>
      <p>ready</p>
    </ErrorFallback>
  );
}

function render(content: ReactNode): void {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(content);
  onTestFinished(() => {
    root.unmount();
    container.remove();
  });
}

function slowCode() {
  const { promise, resolve } = Promise.withResolvers<Sheet>();
  return { code: laterCode(() => promise), arrive: () => resolve(GoodToKnowSheet) };
}
