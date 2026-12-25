import { createBrowserHistory } from "@tanstack/react-router";
import { afterEach, expect, test } from "vitest";
import { changeVersionCalmly } from "../src/lib/change-version.ts";

const start = window.location.href;
afterEach(() => window.history.replaceState(null, "", start));

test.each([
  ["to another tab", "/phrases", "/settings"],
  ["into a Topic", "/phrases", "/topics/greetings"],
  ["from a Topic to its phrase", "/topics/greetings", "/phrases/hello"],
])("a new version opens with the next move %s, at the address it leads to", (_name, from, to) => {
  const app = openAt(from);
  app.takeOver();
  expect(app.loads).toEqual([]);
  app.history.push(to);
  expect(app.loads).toEqual([to]);
});

test.each([
  ["Start opens the first conversation", "/", "/hello"],
  ["the first conversation leads Home", "/hello", "/"],
  ["Next leads to the next phrase", "/phrases/hello", "/phrases/thank-you"],
  ["the arrow leads back to a list", "/topics/greetings", "/phrases"],
  ["only the search changes", "/phrases/hello", "/phrases/hello?set=numbers"],
])("a new version waits when %s", (_name, from, to) => {
  const app = openAt(from);
  app.takeOver();
  app.history.push(to);
  expect(app.loads).toEqual([]);
});

test("a new version waits while a clip sounds or a window is open, and opens with the next move", () => {
  const app = openAt("/phrases");
  app.takeOver();
  app.isBusy = true;
  app.history.push("/food");
  expect(app.loads).toEqual([]);
  app.isBusy = false;
  app.history.push("/settings");
  expect(app.loads).toEqual(["/settings"]);
});

test("a file that is gone brings the new version at once, and changes nothing without one", () => {
  const app = openAt("/phrases/hello");
  app.loseFile();
  expect(app.loads).toEqual([]);
  app.takeOver();
  app.history.push("/phrases/thank-you");
  app.loseFile();
  expect(app.loads).toEqual(["/phrases/thank-you"]);
});

test("without a new version no move loads the page anew", () => {
  const app = openAt("/phrases");
  app.history.push("/settings");
  expect(app.loads).toEqual([]);
});

function openAt(path: string) {
  window.history.replaceState(null, "", path);
  const history = createBrowserHistory();
  const loads: string[] = [];
  const news = new EventTarget();
  const app = {
    history,
    loads,
    isBusy: false,
    takeOver: () => news.dispatchEvent(new Event("takeover")),
    loseFile: () => news.dispatchEvent(new Event("file-gone")),
  };
  changeVersionCalmly(history, {
    isBusy: () => app.isBusy,
    onTakeover: (tell) => news.addEventListener("takeover", tell),
    onFileGone: (tell) => news.addEventListener("file-gone", tell),
    reload: () => loads.push(window.location.pathname),
  });
  return app;
}
