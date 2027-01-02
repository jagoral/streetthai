import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { renderToString } from "react-dom/server";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { shownScript } from "../src/features/today/first-marks.tsx";
import { FirstPicture } from "../src/features/today/first-picture.tsx";
import {
  knownScenes,
  scenes,
  scenesKey,
  sceneToShow,
  type FirstScene,
} from "../src/features/today/first-scene.ts";
import { newHere } from "../src/features/today/new-here.ts";
import type { TodayName } from "../src/features/today/today-state.ts";
import { TodayView } from "../src/features/today/today-view.tsx";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { wholeLibrary } from "./places-device.ts";
import { openToday, phones } from "./today-phone.ts";

useAppPage("today-first-paint-test", [390, 844]);

const find = (slot: string) => document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);

/** Everything that would jump: the place, its colour, how high the picture is, and what the camera shows. */
function stage() {
  const { scale, translate } = (find("first-camera") ?? find("place-camera"))?.style ?? {};
  return {
    ground: find("today")?.dataset["ground"],
    height: /h-\[clamp\(\S+/.exec(find("today-frame")?.className ?? "")?.[0],
    button: find("today-start-words")?.textContent,
    scale,
    translate,
  };
}

const states: readonly TodayName[] = [
  "new",
  "from-old-app",
  "first-visit-left",
  "first-visit-done",
  "before",
  "left",
  "done",
  "done-whole-talk",
  "long-away",
  "story-missing",
];

/** What is stored already tells the scene before the first talk. */
const keeps = new Set(states.filter((name) => !/^new$|^from-|-left$/.test(name)));

test.each(states)("the next start of %s begins with the picture that stays", async (name) => {
  const phone = await phones[name]();
  const { close } = await openToday(phone);
  await expect.poll(() => find("today")?.dataset["state"]).toBe(name);
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  const last = stage();
  await expect.poll(() => phone.local.has(scenesKey)).toBe(keeps.has(name));
  const scene = sceneToShow(
    (key) => phone.local.get(key) ?? null,
    new Date(`${phone.day}T19:00:00`),
    knownScenes,
    !phone.hasSignal,
  );
  expect(name === "new").toBe(scene === undefined);
  await close();
  await showFromServer(scene);
  expect(stage()).toEqual(last);
  await expect
    .poll(() => find("first-picture")?.children.length)
    .toBe((scene ?? scenes.newHere).files.length);
});

test("somebody quite new has nothing over Today, and is asked on a page with lines", async () => {
  const phone = await phones.new();
  const { router } = await mountApp("/new", {
    content: wholeLibrary,
    local: phone.local,
    hasNoWord: true,
  });
  await expect.element(page.getByRole("button", { name: /^Start/ })).toBeVisible();
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  await router.navigate({ to: "/new/phrases" });
  await expect.element(page.getByRole("dialog", { name: "Choose your polite word" })).toBeVisible();
});

/** The HTML of the server, after its script ran with this scene. */
async function showFromServer(scene: FirstScene | undefined) {
  const rootRoute = createRootRoute({
    component: () => (
      <TodayView
        shown={newHere}
        isFromServer
        ground="desk"
        picture={<FirstPicture scene={scenes.newHere} />}
        early={{ current: false }}
      />
    ),
  });
  const router = createRouter({ routeTree: rootRoute, history: createMemoryHistory() });
  await router.load();
  onTestFinished(() => document.body.replaceChildren());
  document.body.innerHTML = renderToString(<RouterProvider router={router} />);
  Reflect.set(document, "scene", scene);
  new Function(shownScript)();
  Reflect.deleteProperty(document, "scene");
}
