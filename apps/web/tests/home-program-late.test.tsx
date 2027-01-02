import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { useNextOnHome, type VisitKeeper } from "../src/features/home/use-next-on-home.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { frozenCatalog } from "./frozen-pack.ts";
import { homeSource } from "./home-source.ts";
import { mountRoutes } from "./router-harness.tsx";

/** Home loads the program of today late. A test doesn't wait for that. */
await Promise.all([
  import("../src/features/old-lines/day-on-home.tsx"),
  import("../src/features/old-lines/old-phrase-stage.tsx"),
]);

useAppPage("home-program-late", [1280, 720]);

test("a press on a laptop before the program of today is there is kept when the program comes", async () => {
  let early: Element | undefined;
  let left: string | null | undefined;
  const watch = new MutationObserver(() => {
    if (early !== undefined) return;
    const main = document.querySelector('main [data-settled="true"]')?.closest("main");
    const buttons = [...(main?.querySelectorAll("button") ?? [])];
    const next = buttons.find(({ textContent }) => textContent === "Next phrase");
    if (!main || !next) return;
    early = main;
    left = title();
    next.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    next.click();
    queueMicrotask(() => {
      main.querySelector<HTMLElement>('[aria-label="Previous phrase"]')?.click();
    });
  });
  watch.observe(document.body, { attributes: true, childList: true, subtree: true });
  const { audio } = await mountApp("/");
  await expect.poll(() => audio.started.length).toBeGreaterThan(0);
  audio.finish();
  await expect.poll(() => early?.isConnected).toBe(false);
  watch.disconnect();
  await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();
  expect(left).toBeTruthy();
  expect(title()).toBe(left);
});

test("a press is kept at once, so that a program that comes in the same moment goes on from it", async () => {
  const keeper: VisitKeeper = { homeVisit: undefined };
  const source = homeSource(frozenCatalog);
  let following: string | undefined;
  let kept: string | undefined;
  const Home = () => {
    const home = useNextOnHome({ ...source, keeper });
    following ??= home.following?.phrase.id;
    return (
      <button
        type="button"
        onClick={() => {
          home.goOn(false);
          kept = keeper.homeVisit?.held?.phrase.id;
        }}
      >
        Go on
      </button>
    );
  };
  const { unmount } = mountRoutes({ initialPath: "/", routes: [{ path: "/", component: Home }] });
  await page.getByRole("button", { name: "Go on" }).click();
  unmount();
  expect(following).toBeTruthy();
  expect(kept).toBe(following);
});

function title() {
  return document.querySelector("main h2")?.textContent;
}
