import { createBrowserHistory } from "@tanstack/react-router";
import { afterEach, describe, expect, test } from "vitest";
import {
  createOpenPage,
  openInNewestVersion,
  type Workers,
} from "../src/lib/open-in-newest-version.ts";

const start = window.location.href;
afterEach(() => {
  window.history.replaceState(null, "", start);
  document.body.replaceChildren();
});

describe("a page that nobody has touched", () => {
  test.each(["/", "/phrases/hello", "/days"])("opens %s anew in the new version", (path) => {
    const app = openAt(path);
    app.time = 12_000;
    app.takeOver();
    expect(app.loads).toEqual([path]);
  });

  test("opens anew when the new version took over before anything listened", () => {
    expect(openAt("/", { isWaiting: true }).loads).toEqual(["/"]);
  });

  test("stays without a new version, and when it comes late", () => {
    const app = openAt("/");
    app.beReady();
    app.time = 20_001;
    app.takeOver();
    expect(app.loads).toEqual([]);
  });

  test.each(["pointerdown", "click", "keydown", "wheel", "touchmove", "input"])(
    "is touched by %s",
    (type) => {
      const app = openAt("/");
      touch(type);
      app.takeOver();
      expect(app.loads).toEqual([]);
    },
  );

  test("is touched by a tap before anything listened", () => {
    expect(openAt("/", { isTouched: true, isWaiting: true }).loads).toEqual([]);
  });

  test("is touched by a focus that moves, and not by one that comes back with the window", () => {
    const button = addButton();
    button.focus();
    const app = openAt("/");
    button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    app.takeOver();
    expect(app.loads).toEqual(["/"]);
    const moved = openAt("/");
    addButton().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    moved.takeOver();
    expect(moved.loads).toEqual([]);
  });

  test("is touched by a scroll, and not by the one that puts it back to its place", () => {
    const app = openAt("/");
    touch("scroll");
    app.takeOver();
    expect(app.loads).toEqual(["/"]);
    const scrolled = openAt("/");
    scrolled.time = 1001;
    touch("scroll");
    scrolled.takeOver();
    expect(scrolled.loads).toEqual([]);
  });

  test("is touched by a move, and not when a page leads on by itself", () => {
    const app = openAt("/phrases");
    app.history.push("/topics/greetings");
    app.takeOver();
    expect(app.loads).toEqual([]);
    const ledOn = openAt("/settings/pass");
    ledOn.history.replace("/settings");
    ledOn.takeOver();
    expect(ledOn.loads).toEqual(["/settings"]);
  });

  test("stays while it is in use or a field holds words", () => {
    const app = openAt("/");
    app.isInUse = true;
    app.takeOver();
    app.isInUse = false;
    const field = document.createElement("input");
    field.value = "rice";
    document.body.append(field);
    app.beReady();
    expect(app.loads).toEqual([]);
    field.remove();
    app.beReady();
    expect(app.loads).toEqual(["/"]);
  });

  test("loads no second time within a minute, when two servers answer in turn", () => {
    const notes = createNotes();
    const first = openAt("/", { notes });
    first.time = 3000;
    first.takeOver();
    const second = openAt("/", { notes });
    second.time = 6000;
    second.takeOver();
    const later = openAt("/", { notes });
    later.beAway(300_000);
    later.takeOver();
    expect([first.loads, second.loads, later.loads]).toEqual([["/"], [], ["/"]]);
  });

  test("never loads by itself where the browser keeps no notes", () => {
    const app = openAt("/", { notes: { lastLoad: () => undefined, noteLoad: () => false } });
    app.takeOver();
    expect(app.loads).toEqual([]);
  });
});

describe("back from the background", () => {
  test("the app looks for a new version when it opens, each time it is back, and now and then in front", () => {
    const app = openAt("/");
    expect(app.looks).toBe(1);
    app.beLookTime();
    expect(app.looks).toBe(2);
    app.show(false);
    app.beLookTime();
    expect(app.looks).toBe(2);
    app.show(true);
    app.show(true);
    expect(app.looks).toBe(3);
  });

  test("after a long absence a version that waits comes at once", () => {
    const app = openAt("/topics/greetings", { isTouched: true });
    app.takeOver();
    app.beAway(299_999);
    expect(app.loads).toEqual([]);
    app.beAway(300_000);
    expect(app.loads).toEqual(["/topics/greetings"]);
  });

  test("after a long absence a version that comes soon loads, unless the Learner goes on first", () => {
    const app = openAt("/food", { isTouched: true });
    app.beAway(300_000);
    app.time += 4000;
    app.takeOver();
    expect(app.loads).toEqual(["/food"]);
    const goesOn = openAt("/food", { isTouched: true });
    goesOn.beAway(300_000);
    touch("pointerdown");
    goesOn.takeOver();
    expect(goesOn.loads).toEqual([]);
  });

  test.each([
    "/talk",
    "/start",
    "/sounds",
    "/prices",
    "/answers",
    "/plans",
    "/phrases/build/hello",
    "/phrases/words/numbers",
    "/settings/account",
  ])("the progress on %s stays, however long the absence", (path) => {
    const app = openAt(path, { isTouched: true });
    app.takeOver();
    app.beAway(86_400_000);
    expect(app.loads).toEqual([]);
  });
});

describe("the browser", () => {
  test("tells of leaving and coming back, and when the signal is back", () => {
    const seen: (boolean | "signal")[] = [];
    const page = createOpenPage();
    page.onSight((isInFront) => seen.push(isInFront));
    page.onLookTime(() => seen.push("signal"));
    window.dispatchEvent(new Event("pagehide"));
    window.dispatchEvent(new Event("pageshow"));
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("online"));
    expect(seen).toEqual([false, true, true, "signal"]);
  });

  test("tells once that a version is ready, also when it already is", () => {
    const next = Object.assign(new EventTarget(), activating);
    const workers: Workers = Object.assign(new EventTarget(), { controller: next });
    let told = 0;
    createOpenPage(workers).onReady(() => {
      told += 1;
    });
    expect(told).toBe(0);
    next.state = "activated";
    next.dispatchEvent(new Event("statechange"));
    next.dispatchEvent(new Event("statechange"));
    expect(told).toBe(1);
    workers.dispatchEvent(new Event("controllerchange"));
    expect(told).toBe(2);
  });
});

interface WorkerState {
  state: ServiceWorkerState;
}

const activating: WorkerState = { state: "activating" };

/** Opens a page at a time of 0 ms. `takeOver` lets a new version take over, ready to answer. */
function openAt(
  path: string,
  { isTouched = false, isWaiting = false, notes = createNotes() } = {},
) {
  window.history.replaceState(null, "", path);
  const history = createBrowserHistory();
  const loads: string[] = [];
  const app = {
    history,
    loads,
    isWaiting,
    isInUse: false,
    time: 0,
    looks: 0,
    show: (_isInFront: boolean) => {},
    beLookTime: () => {},
    beReady: () => {},
    /** Leaves the app and comes back after so many ms. */
    beAway: (absence: number) => {
      app.show(false);
      app.time += absence;
      app.show(true);
    },
    takeOver: () => {
      app.isWaiting = true;
      app.beReady();
    },
  };
  const version = {
    isWaiting: () => app.isWaiting,
    isTouched,
    isInUse: () => app.isInUse,
    change: () => {
      history.flush();
      loads.push(window.location.pathname);
    },
  };
  openInNewestVersion(history, version, {
    ...createOpenPage(),
    now: () => app.time,
    onReady: (tell) => {
      app.beReady = tell;
      tell();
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
  });
  return app;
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

function touch(type: string): void {
  document.body.dispatchEvent(new Event(type, { bubbles: true }));
}

function addButton(): HTMLButtonElement {
  const button = document.createElement("button");
  document.body.append(button);
  return button;
}
