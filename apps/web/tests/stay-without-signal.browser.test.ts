import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  type AnyRouter,
  type RouterHistory,
} from "@tanstack/react-router";
import { expect, test } from "vitest";
import { stayWithoutSignal } from "../src/lib/stay-without-signal.ts";

test("a tap that waits for a silent server goes on as soon as the signal is back", async () => {
  const { router, signal, asked } = openHome({ doesServerAnswer: () => new Promise(() => {}) });
  signal(false);
  void router.navigate({ to: "/settings" });
  await asked;
  expect(router.history.location.pathname).toBe("/");
  signal(true);
  await expect.poll(() => router.history.location.pathname).toBe("/settings");
});

test("only the last of two taps goes on when the signal is back", async () => {
  const { router, signal, asked } = openHome({ doesServerAnswer: () => new Promise(() => {}) });
  const seen: string[] = [];
  const history: RouterHistory = router.history;
  history.subscribe(({ location }) => seen.push(location.pathname));
  signal(false);
  void router.navigate({ to: "/settings" });
  await asked;
  void router.navigate({ to: "/food" });
  signal(true);
  await expect.poll(() => router.history.location.pathname).toBe("/food");
  expect(seen).toEqual(["/food"]);
});

test("a tap stays on the open page when the server cannot be reached", async () => {
  const answer = Promise.withResolvers<boolean>();
  const { router, signal, asked } = openHome({ doesServerAnswer: () => answer.promise });
  signal(false);
  const move = router.navigate({ to: "/settings" });
  await asked;
  answer.resolve(false);
  await move;
  signal(true);
  expect(router.history.location.pathname).toBe("/");
});

interface Server {
  readonly doesServerAnswer: () => Promise<boolean>;
}

/** Home of an app whose other pages cannot load, with a signal to turn off and on. */
function openHome({ doesServerAnswer }: Server) {
  const root = createRootRoute();
  const page = (path: string) =>
    createRoute({
      getParentRoute: () => root,
      path,
      loader: () => Promise.reject(new Error("no signal")),
    });
  const router: AnyRouter = createRouter({
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: "/" }),
      page("/settings"),
      page("/food"),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  const asked = Promise.withResolvers<void>();
  const listeners: ((isOffline: boolean) => void)[] = [];
  stayWithoutSignal(router, {
    watch: (listener) => void listeners.push(listener),
    isAppStored: () => false,
    doesServerAnswer: () => {
      asked.resolve();
      return doesServerAnswer();
    },
  });
  const signal = (isOn: boolean) => {
    for (const tell of listeners) tell(!isOn);
  };
  return { router, signal, asked: asked.promise };
}
