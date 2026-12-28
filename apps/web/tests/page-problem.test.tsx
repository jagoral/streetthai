import type { RouteComponent } from "@tanstack/react-router";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { AppErrorView } from "../src/components/app-error-view.tsx";
import { LearnerShell } from "../src/components/app-shell.tsx";
import { createAsking } from "../src/lib/change-version.ts";
import { PageNotFound, PageNotLoaded } from "../src/components/page-problem.tsx";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

useRidePage();

test("a page that is not here says so, takes the focus and offers only Home", async () => {
  mountProblem(() => <PageNotFound />);
  const title = page.getByRole("heading", { level: 1, name: "This page isn't here" });
  await expect.element(title).toHaveFocus();
  expect(page.getByRole("button").elements()).toHaveLength(0);
  await expect.element(page.getByRole("link")).toHaveAttribute("href", "/");
  await page.getByRole("link", { name: "Go to Learn" }).click();
  await expect.element(page.getByText("the Home tab")).toBeVisible();
});

test("a page that failed tries again, and Back shows only when there is a way back", async () => {
  let tries = 0;
  const { router } = mountProblem(() => <PageNotLoaded onTryAgain={() => (tries += 1)} />);
  await expect
    .element(page.getByRole("heading", { level: 1, name: "This page didn't load" }))
    .toHaveFocus();
  await page.getByRole("button", { name: "Try again" }).click();
  expect(tries).toBe(1);
  await expect.element(page.getByRole("button", { name: "Back" })).not.toBeInTheDocument();

  router.history.push("/");
  await expect.element(page.getByText("the Home tab")).toBeVisible();
  router.history.push("/problem");
  await page.getByRole("button", { name: "Back" }).click();
  await expect.element(page.getByText("the Home tab")).toBeVisible();
});

test.each(["light", "dark"] as const)(
  "at 360px and 200%% text a failed tab screen keeps both ways on over the tab bar in %s",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(2);
    mountProblem(() => <PageNotLoaded onTryAgain={() => {}} />, LearnerShell);
    const home = page.getByRole("link", { name: "Go to Learn" });
    await expect.element(home).toBeInTheDocument();
    const main = page.getByRole("main").element();
    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    window.scrollTo(0, document.documentElement.scrollHeight);
    expectNoOverlap([home.element(), page.getByRole("navigation").element()]);
  },
);

test("from 1024px the page stands beside the rail with a button as wide as its words", async () => {
  await page.viewport(1280, 800);
  mountProblem(() => <PageNotFound />);
  const home = page.getByRole("link", { name: "Go to Learn" });
  await expect.element(home).toBeVisible();
  expect(boxOf(home.element()).width).toBeLessThan(240);
});

test("from 1024px a page that failed has Try again too, as wide as its words", async () => {
  await page.viewport(1280, 800);
  mountProblem(() => <AppErrorView />, LearnerShell);
  await expect.element(page.getByRole("alert")).toBeVisible();
  const button = page.getByRole("button", { name: "Try again" });
  await expect.element(button).toBeVisible();
  expect(boxOf(button.element()).width).toBeLessThan(240);
  expectReadable(page.getByRole("main").element());
});

test.each([
  ["phone", 390, "heading", "This page didn't load"],
  ["laptop", 1280, "button", "Try again"],
] as const)(
  "on a %s the page stays empty while the app asks the server, and then says what is wrong",
  async (_name, width, role, name) => {
    await page.viewport(width, 844);
    const asking = createAsking();
    asking.set(true);
    mountProblem(() => <AppErrorView asking={asking} />, LearnerShell);
    const main = page.getByRole("main");
    await expect.element(main).toHaveAttribute("aria-busy", "true");
    expect(main.element().textContent).toBe("");
    asking.set(false);
    await expect.element(page.getByRole(role, { name })).toBeVisible();
  },
);

function mountProblem(component: RouteComponent, layout?: RouteComponent) {
  return mountPaths({
    initialPath: "/problem",
    ...(layout === undefined ? {} : { layout }),
    routes: [
      { path: "/", component: () => <p>the Home tab</p> },
      { path: "/problem", component },
    ],
  });
}
