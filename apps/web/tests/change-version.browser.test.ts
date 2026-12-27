import { createBrowserHistory } from "@tanstack/react-router";
import { afterEach, describe, expect, test } from "vitest";
import {
  changeVersionCalmly,
  createSurroundings,
  type Workers,
} from "../src/lib/change-version.ts";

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

describe("a page that nobody has touched", () => {
  test.each(["/", "/phrases/hello", "/hello"])("opens %s anew in the new version", (path) => {
    const app = openAt(path, { isTouched: false });
    app.time = 12_000;
    app.takeOver();
    expect(app.loads).toEqual([path]);
  });

  test("waits until the new version is ready to answer, and a touch before that keeps the page", () => {
    const app = openAt("/", { isTouched: false });
    changeWorker();
    changeWorker();
    expect(app.loads).toEqual([]);
    app.beReady();
    expect(app.loads).toEqual(["/"]);
    const touched = openAt("/", { isTouched: false });
    changeWorker();
    changeWorker();
    touch("pointerdown");
    touched.beReady();
    expect(touched.loads).toEqual([]);
  });

  test("the browser tells once that a version is ready, also when it already is", () => {
    const next = Object.assign(new EventTarget(), startingWorker);
    const workers = Object.assign(new EventTarget(), { controller: next });
    let told = 0;
    plainSurroundings(workers).onReady(() => {
      told += 1;
    });
    workers.dispatchEvent(new Event("controllerchange"));
    expect(told).toBe(0);
    next.state = "activated";
    next.dispatchEvent(new Event("statechange"));
    next.dispatchEvent(new Event("statechange"));
    expect(told).toBe(1);
    workers.dispatchEvent(new Event("controllerchange"));
    expect(told).toBe(2);
  });

  test("stays when the new version comes late", () => {
    const app = openAt("/", { isTouched: false });
    app.time = 20_001;
    app.takeOver();
    expect(app.loads).toEqual([]);
    app.history.push("/settings");
    expect(app.loads).toEqual(["/settings"]);
  });

  test.each(["pointerdown", "click", "keydown", "wheel", "touchmove", "input"])(
    "is touched by %s, and then the new version waits for the next tab",
    (type) => {
      const app = openAt("/", { isTouched: false });
      touch(type);
      app.takeOver();
      expect(app.loads).toEqual([]);
      app.history.push("/settings");
      expect(app.loads).toEqual(["/settings"]);
    },
  );

  test("is touched by a focus that moves, and not by one that comes back with the window", () => {
    const button = document.createElement("button");
    document.body.append(button);
    button.focus();
    const app = openAt("/", { isTouched: false });
    button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    app.takeOver();
    expect(app.loads).toEqual(["/"]);
    const moved = openAt("/", { isTouched: false });
    const other = document.createElement("button");
    document.body.append(other);
    other.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    moved.takeOver();
    expect(moved.loads).toEqual([]);
  });

  test("is touched by a scroll, and not by the one that puts it back to its place", () => {
    const app = openAt("/", { isTouched: false });
    touch("scroll");
    app.takeOver();
    expect(app.loads).toEqual(["/"]);
    const scrolled = openAt("/", { isTouched: false });
    scrolled.time = 1001;
    touch("scroll");
    scrolled.takeOver();
    expect(scrolled.loads).toEqual([]);
  });

  test("is touched by the way back, which a swipe asks for without a tap", () => {
    const app = openAt("/phrases", { isTouched: false });
    app.history.push("/topics/greetings");
    app.takeOver();
    expect(app.loads).toEqual([]);
  });

  test("stays while a clip sounds, a window is open or a field holds words", () => {
    const app = openAt("/", { isTouched: false });
    app.isSounding = true;
    app.takeOver();
    app.isSounding = false;
    const dialog = openWindow();
    app.takeOver();
    dialog.remove();
    const field = document.createElement("input");
    field.value = "rice";
    document.body.append(field);
    app.takeOver();
    expect(app.loads).toEqual([]);
    field.remove();
    app.takeOver();
    expect(app.loads).toEqual(["/"]);
  });

  test("loads no second time within a minute, when two servers answer in turn", () => {
    const notes = createNotes();
    const first = openAt("/", { isTouched: false, notes });
    first.time = 3000;
    first.takeOver();
    const second = openAt("/", { isTouched: false, isReload: true, notes });
    second.time = 6000;
    second.takeOver();
    const later = openAt("/", { isTouched: false, notes });
    later.time = 63_000;
    later.beAway(300_000);
    later.takeOver();
    expect([first.loads, second.loads, later.loads]).toEqual([["/"], [], ["/"]]);
  });

  test("never loads by itself where the browser keeps no notes", () => {
    const notes = { lastLoad: () => undefined, noteLoad: () => false };
    const app = openAt("/", { isTouched: false, notes });
    app.takeOver();
    expect(app.loads).toEqual([]);
  });
});

test("it is time to look for a new version once the page has loaded, and when the signal is back", () => {
  let looks = 0;
  plainSurroundings().onLookTime(() => {
    looks += 1;
  });
  expect(looks).toBe(1);
  window.dispatchEvent(new Event("online"));
  expect(looks).toBe(2);
});

describe("back from the background", () => {
  test("the app looks for a new version each time, and now and then while it is in front", () => {
    const app = openAt("/");
    app.beLookTime();
    expect(app.looks).toBe(1);
    app.show(false);
    app.beLookTime();
    expect(app.looks).toBe(1);
    app.show(true);
    app.show(true);
    expect(app.looks).toBe(2);
  });

  test("after a long absence a version that waits comes at once", () => {
    const app = openAt("/topics/greetings");
    app.takeOver();
    app.beAway(299_999);
    expect(app.loads).toEqual([]);
    app.beAway(300_000);
    expect(app.loads).toEqual(["/topics/greetings"]);
  });

  test("after a long absence a version that comes soon loads, unless the Learner goes on first", () => {
    const app = openAt("/food");
    app.beAway(300_000);
    app.time += 4000;
    app.takeOver();
    expect(app.loads).toEqual(["/food"]);
    const goesOn = openAt("/food");
    goesOn.beAway(300_000);
    touch("pointerdown");
    goesOn.takeOver();
    expect(goesOn.loads).toEqual([]);
  });

  test.each([
    "/hello",
    "/sounds",
    "/prices",
    "/answers",
    "/plans",
    "/phrases/build/hello",
    "/phrases/words/numbers",
    "/settings/account",
  ])("the progress on %s stays, however long the absence", (path) => {
    const app = openAt(path);
    app.takeOver();
    app.beAway(86_400_000);
    expect(app.loads).toEqual([]);
  });

  test("the browser tells of leaving and coming back", () => {
    const seen: boolean[] = [];
    plainSurroundings().onSight((isInFront) => seen.push(isInFront));
    window.dispatchEvent(new Event("pagehide"));
    window.dispatchEvent(new Event("pageshow"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(seen).toEqual([false, true, true]);
  });
});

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

/** Long enough for the answer of the server in these tests, which is there at once. */
async function answered(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

/** The page of a test has no worker, so the first one that takes over is the one it came with. */
function openAt(path: string, { isReload = false, isTouched = true, notes = createNotes() } = {}) {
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
    losePatience: () => {},
    arrive: () => {},
    time: 0,
    looks: 0,
    show: (_isInFront: boolean) => {},
    beLookTime: () => {},
    /** Leaves the app and comes back after so many ms. */
    beAway: (absence: number) => {
      app.show(false);
      app.time += absence;
      app.show(true);
    },
    beReady: () => {},
    takeOver: () => {
      changeWorker();
      changeWorker();
      app.beReady();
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
    now: () => app.time,
    onReady: (tell) => {
      app.beReady = tell;
    },
    onSight: (tell) => {
      app.show = tell;
    },
    onLookTime: (tell) => {
      app.beLookTime = tell;
    },
    look: () => {
      app.looks += 1;
    },
    ...notes,
    onFileGone: (tell) => {
      loseFile = tell;
    },
    reload: () => loads.push(window.location.pathname),
  });
  if (isTouched) touch("pointerdown");
  return app;
}

interface WorkerState {
  state: ServiceWorkerState;
}

const startingWorker: WorkerState = { state: "activating" };

/** What the browser itself tells, for a page where the app does nothing. */
function plainSurroundings(workers?: Workers) {
  const app = {
    isSounding: () => false,
    onArrival: () => {},
    doesServerAnswer: () => Promise.resolve(true),
    onAsking: () => {},
  };
  return createSurroundings(app, workers);
}

function touch(type: string): void {
  document.body.dispatchEvent(new Event(type, { bubbles: true }));
}

/** What one tab notes about its own loads, which stays when its page is loaded anew. */
function createNotes() {
  let last: number | undefined;
  return {
    lastLoad: () => last,
    noteLoad: (time: number) => {
      last = time;
      return true;
    },
  };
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
