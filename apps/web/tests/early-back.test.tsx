import { useHydrated } from "@tanstack/react-router";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeAll, expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { EarlyBack, earlyBackScript, wayBackMark } from "../src/lib/early-back.tsx";

beforeAll(() => {
  const script = document.createElement("script");
  script.textContent = earlyBackScript;
  document.body.append(script);
});

test("a tap on Back before the app runs waits, and then leads where the app says", async () => {
  const app = serverPage();
  await back().click();
  expect(location.hash).toBe("");
  expect(style()).toBe("0.6");
  app.run();
  await expect.poll(() => app.opened).toEqual(["#set"]);
  expect(style()).toBe("");
});

test("two quick taps on Back before the app runs lead back once", async () => {
  const app = serverPage();
  await back().dblClick();
  app.run();
  await expect.poll(() => app.opened).toEqual(["#set"]);
});

test("once the app runs, a tap on Back leads back at once", async () => {
  const app = serverPage();
  app.run();
  await expect.poll(() => back().element().getAttribute("href")).toBe("#set");
  await back().click();
  expect(app.opened).toEqual(["#set"]);
});

function serverPage() {
  const host = document.createElement("div");
  const opened: string[] = [];
  const html = <Page onOpen={(href) => opened.push(href)} />;
  const { dataset } = document.documentElement;
  dataset["hydrated"] = "false";
  host.innerHTML = renderToString(html);
  document.body.append(host);
  let root: Root | undefined;
  onTestFinished(() => {
    root?.unmount();
    host.remove();
    delete dataset["hydrated"];
  });
  return {
    opened,
    run() {
      dataset["hydrated"] = "true";
      root = hydrateRoot(host, html);
    },
  };
}

interface PageProps {
  onOpen: (href: string) => void;
}

/** Its HTML leads to the usual place, and only the app knows the Word Set. */
function Page({ onOpen }: PageProps) {
  const href = useHydrated() ? "#set" : "#place";
  return (
    <>
      <EarlyBack />
      <a
        href={href}
        {...wayBackMark}
        onClick={(event) => {
          event.preventDefault();
          onOpen(href);
        }}
      >
        Back
      </a>
    </>
  );
}

function back() {
  return page.getByText("Back", { exact: true });
}

function style(): string {
  const link = back().element();
  return link instanceof HTMLElement ? link.style.opacity : "no link";
}
