import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { useEffect, useImperativeHandle } from "react";
import { createRoot } from "react-dom/client";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import type { VisitOpenProps } from "../src/features/first-visit/visit-open.tsx";
import { FirstVisitStart } from "../src/features/first-visit/visit-start.tsx";
import type { Soup } from "../src/features/first-visit/visit-run.ts";
import { useAppPage } from "./app-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";

useAppPage("first-visit-start-test", [390, 844]);

/** Opens the two bowls in front of a visit that cannot load so many times. */
async function openSoups(failures: number, hasStarted = false) {
  const opened = { anew: 0 };
  const chosen: Soup[] = [];
  const asked: (() => void)[] = [];
  const load = () =>
    new Promise<typeof Visit>((resolve, reject) => {
      const isLost = asked.length < failures;
      asked.push(() => (isLost ? reject(new Error("no signal")) : resolve(Visit)));
    });
  function Visit({ onOpenChange, start }: VisitOpenProps) {
    useEffect(() => onOpenChange(false), [onOpenChange]);
    useImperativeHandle(start, () => ({
      choose: (soup) => void chosen.push(soup),
      openSound: () => {},
    }));
    return null;
  }
  const openAnew = () => void (opened.anew += 1);
  const learner = { voice: undefined, hasStarted, isKnown: true };
  const root = createRootRoute();
  const route = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: () => <FirstVisitStart load={load} openAnew={openAnew} />,
  });
  const context = {
    audio: new FakeAudioPlayer(),
    db: { learner: { subscribe: () => () => {}, read: () => learner } },
  };
  const router = createRouter({
    routeTree: root.addChildren([route]),
    history: createMemoryHistory(),
    context,
  });
  const container = document.body.appendChild(document.createElement("div"));
  const app = createRoot(container);
  onTestFinished(() => {
    app.unmount();
    container.remove();
  });
  app.render(<RouterProvider router={router} />);
  await expect.poll(() => asked.length).toBe(1);
  return { chosen, asked, opened };
}

const bowl = page.getByRole("button", { name: "Spicy soup" });
const isPressed = () => bowl.element().getAttribute("aria-busy");

test("a soup that was tapped can be tapped again when the visit could not load", async () => {
  const { chosen, asked } = await openSoups(1);
  await bowl.click();
  expect(isPressed()).toBe("true");
  asked[0]?.();
  await expect.poll(isPressed).toBe("false");
  expect(asked).toHaveLength(1);

  await bowl.click();
  await expect.poll(() => asked.length).toBe(2);
  asked[1]?.();
  await expect.poll(() => chosen).toEqual(["spicy"]);
  await expect.poll(isPressed).toBe("false");
});

test("somebody in the middle of their visit has something to tap when it could not load", async () => {
  const { asked } = await openSoups(1, true);
  expect(bowl.elements()).toEqual([]);
  asked[0]?.();
  await expect.element(bowl).toBeVisible();
  await bowl.click();
  await expect.poll(() => asked.length).toBe(2);
});

test("when a tap could not load the visit either, the page opens anew, and never without a tap", async () => {
  const { asked, opened } = await openSoups(2);
  asked[0]?.();
  await bowl.click();
  await expect.poll(() => asked.length).toBe(2);
  expect(opened.anew).toBe(0);
  asked[1]?.();
  await expect.poll(() => opened.anew).toBe(1);
  await expect.poll(isPressed).toBe("false");
  expect(asked).toHaveLength(2);
});
