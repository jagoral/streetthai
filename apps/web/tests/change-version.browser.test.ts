import { createBrowserHistory } from "@tanstack/react-router";
import { afterEach, describe, expect, test } from "vitest";
import {
  changeVersionCalmly,
  createSurroundings,
  type Surroundings,
} from "../src/lib/change-version.ts";
import type { VersionChange } from "../src/lib/open-in-newest-version.ts";

const start = window.location.href;
/** Tells the app that was opened last that a file is gone. It says whether it takes care of that. */
let loseFile: () => boolean = () => false;
afterEach(() => {
  window.history.replaceState(null, "", start);
  document.body.replaceChildren();
});

test.each([
  ["Phrases to Settings", "/phrases", "/settings"],
  ["Home to Food", "/", "/food"],
])("a new version opens with the tap from %s, at the address it leads to", (_name, from, to) => {
  const app = openAt(from);
  app.takeOver();
  expect(app.loads).toEqual([]);
  app.history.push(to);
  expect(app.loads).toEqual([to]);
});

test.each([
  ["a Topic opens from the list, whose place is only in memory", "/phrases", "/topics/greetings"],
  ["a click opens a phrase that plays at once", "/topics/greetings", "/phrases/hello"],
  ["Start opens the first conversation", "/", "/hello"],
  ["the first conversation leads Home", "/hello", "/"],
  ["Next leads to the next phrase", "/phrases/hello", "/phrases/thank-you"],
  ["the arrow leads back to a list", "/topics/greetings", "/phrases"],
  ["only the search changes", "/phrases", "/phrases?set=numbers"],
])("a new version waits when %s", (_name, from, to) => {
  const app = openAt(from);
  app.takeOver();
  app.history.push(to);
  expect(app.loads).toEqual([]);
});

test("a new version waits while a clip sounds, and opens with the next tab", () => {
  const app = openAt("/phrases");
  app.takeOver();
  app.isSounding = true;
  app.history.push("/food");
  expect(app.loads).toEqual([]);
  app.isSounding = false;
  app.history.push("/settings");
  expect(app.loads).toEqual(["/settings"]);
});

test("a new version waits while a window is open", () => {
  const app = openAt("/phrases");
  app.takeOver();
  const dialog = openWindow();
  app.history.push("/food");
  expect(app.loads).toEqual([]);
  dialog.remove();
  app.history.push("/settings");
  expect(app.loads).toEqual(["/settings"]);
});

test("a file that is gone brings the new version at once, and changes nothing without one", () => {
  const app = openAt("/phrases/hello");
  loseFile();
  expect(app.loads).toEqual([]);
  app.takeOver();
  app.history.push("/phrases/thank-you");
  loseFile();
  expect(app.loads).toEqual(["/phrases/thank-you"]);
});

test("a file that is gone never loads the page anew under an open window", () => {
  const app = openAt("/plans");
  app.takeOver();
  const dialog = openWindow();
  loseFile();
  expect(app.loads).toEqual([]);
  dialog.remove();
  loseFile();
  expect(app.loads).toEqual(["/plans"]);
});

test("a file that is gone waits while the Learner types, and Try again brings the new version", () => {
  const app = openAt("/phrases/words");
  app.takeOver();
  const field = document.createElement("input");
  document.body.append(field);
  field.focus();
  loseFile();
  expect(app.loads).toEqual([]);
  field.blur();
  loseFile();
  expect(app.loads).toEqual(["/phrases/words"]);
});

test("a move under a window that is still closing gets the file it needs from the new version", () => {
  const app = openAt("/plans");
  app.takeOver();
  openWindow();
  app.history.push("/phrases/hello");
  expect(app.loads).toEqual([]);
  loseFile();
  expect(app.loads).toEqual(["/phrases/hello"]);
});

test("a window that opens after such a move is safe again", () => {
  const app = openAt("/plans");
  app.takeOver();
  const closing = openWindow();
  app.history.push("/settings/account");
  closing.remove();
  openWindow();
  loseFile();
  expect(app.loads).toEqual([]);
});

test("without a new version no move loads the page anew", () => {
  const app = openAt("/phrases");
  app.history.push("/settings");
  expect(app.loads).toEqual([]);
});

test("the version that the page came with is not a new one", () => {
  const app = openAt("/phrases");
  changeWorker();
  app.history.push("/settings");
  expect(app.loads).toEqual([]);
  changeWorker();
  app.history.push("/food");
  expect(app.loads).toEqual(["/food"]);
});

test("the part for an untouched page learns what waits and what is in use, and can load the page", async () => {
  const given: VersionChange[] = [];
  const app = openAt("/food", {
    opening: Promise.resolve((_history, version) => given.push(version)),
  });
  await answered();
  const [version] = given;
  expect(version?.isTouched).toBe(false);
  expect([version?.isWaiting(), version?.isInUse()]).toEqual([false, false]);
  app.takeOver();
  app.isSounding = true;
  expect([version?.isWaiting(), version?.isInUse()]).toEqual([true, true]);
  app.isSounding = false;
  const dialog = openWindow();
  expect(version?.isInUse()).toBe(true);
  dialog.remove();
  version?.change();
  expect(app.loads).toEqual(["/food"]);
});

test.each(["pointerdown", "keydown"])(
  "that part learns of a %s before it was there",
  async (type) => {
    const given: VersionChange[] = [];
    openAt("/food", { opening: Promise.resolve((_history, version) => given.push(version)) });
    document.body.dispatchEvent(new Event(type, { bubbles: true }));
    await answered();
    expect(given.map(({ isTouched }) => isTouched)).toEqual([true]);
  },
);

describe("on a first visit, when nothing is stored", () => {
  test("a file that is gone loads the page that the tap leads to, and once", async () => {
    const app = openAt("/");
    app.history.push("/settings");
    expect([loseFile(), loseFile(), loseFile()]).toEqual([true, true, true]);
    expect(app.isAsking).toBe(true);
    await expect.poll(() => app.loads).not.toEqual([]);
    loseFile();
    await answered();
    expect(app.loads).toEqual(["/settings"]);
    expect(app.isAsking).toBe(true);
    const again = openAt("/settings", { isReload: true });
    expect(loseFile()).toBe(true);
    await answered();
    expect(again.loads).toEqual([]);
  });

  test("a file that is gone while the page only prepares the next one loads nothing", async () => {
    const app = openAt("/food");
    app.history.push("/");
    app.arrive();
    expect(loseFile()).toBe(false);
    await answered();
    expect(app.loads).toEqual([]);
  });

  test("a page that leads on by itself never loads anew", async () => {
    const app = openAt("/settings/pass");
    app.history.replace("/settings");
    loseFile();
    await answered();
    expect(app.loads).toEqual([]);
  });

  test("without a connection the page stays", async () => {
    const app = openAt("/");
    app.isOnline = false;
    app.history.push("/settings");
    loseFile();
    await answered();
    expect(app.loads).toEqual([]);
    expect(app.isAsking).toBe(false);
  });

  test("a server that never answers is asked only for a while", async () => {
    const app = openAt("/");
    app.isSilent = true;
    app.history.push("/settings");
    loseFile();
    await answered();
    expect(app.isAsking).toBe(true);
    app.losePatience();
    await answered();
    expect(app.isAsking).toBe(false);
    expect(app.loads).toEqual([]);
  });

  test("a Learner who goes on before the server answers is not held back", async () => {
    const app = openAt("/");
    app.history.push("/settings");
    loseFile();
    app.history.push("/food");
    app.arrive();
    await answered();
    expect(app.loads).toEqual([]);
    expect(app.isAsking).toBe(false);
  });
});

/** The part for an untouched page has tests of its own. */
const never: ReturnType<Surroundings["loadOpening"]> = new Promise(() => {});

/** Long enough for the answer of the server in these tests, which is there at once. */
async function answered(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

/** The page of a test has no worker, so the first one that takes over is the one it came with. */
function openAt(path: string, { isReload = false, opening = never } = {}) {
  window.history.replaceState(null, "", path);
  const history = createBrowserHistory();
  const loads: string[] = [];
  const app = {
    history,
    loads,
    isSounding: false,
    isOnline: true,
    isSilent: false,
    isAsking: false,
    opening,
    losePatience: () => {},
    arrive: () => {},
    takeOver: () => {
      changeWorker();
      changeWorker();
    },
  };
  changeVersionCalmly(history, {
    ...createSurroundings({
      isSounding: () => app.isSounding,
      onArrival: (tell) => {
        app.arrive = tell;
      },
      doesServerAnswer: () =>
        app.isSilent ? new Promise(() => {}) : Promise.resolve(app.isOnline),
      onAsking: (isAsking) => {
        app.isAsking = isAsking;
      },
    }),
    patience: () =>
      new Promise((resolve) => {
        app.losePatience = () => resolve(false);
      }),
    isReload: () => isReload,
    onFileGone: (tell) => {
      loseFile = tell;
    },
    reload: () => loads.push(window.location.pathname),
    loadOpening: () => app.opening,
  });
  return app;
}

function changeWorker(): void {
  navigator.serviceWorker.dispatchEvent(new Event("controllerchange"));
}

function openWindow(): HTMLElement {
  const dialog = document.createElement("div");
  dialog.setAttribute("role", "dialog");
  document.body.append(dialog);
  return dialog;
}
