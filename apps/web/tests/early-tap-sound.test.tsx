import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeAll, expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { earlyTapScript, useEarlyTap } from "../src/audio/early-tap-sound.tsx";

beforeAll(() => {
  const script = document.createElement("script");
  script.textContent = earlyTapScript;
  document.body.append(script);
});

test("an early tap looks pressed and starts the element of the player in silence, and the word plays once the app runs", async () => {
  const app = serverPage();
  await button("go").click();
  expect(fillOf("go")).toBe("");
  const started = new Audio();
  expect([started.muted, started.loop, started.paused]).toEqual([true, true, false]);
  expect(new Audio(), "only the first one is the element of the tap").not.toBe(started);
  expect(app.pressed).toEqual([]);
  app.run();
  await expect.poll(() => app.pressed).toEqual(["go"]);
  expect(fillOf("go")).toBeUndefined();
  expect(started.paused).toBe(true);
});

test("a button without a ground of its own gets smaller and paler while it is pressed", async () => {
  const app = serverPage();
  await button("Play all").click();
  expect(styleOf("Play all")).toBe("0.9 0.6");
  app.run();
  await expect.poll(() => app.pressed).toEqual(["Play all"]);
  expect(styleOf("Play all")).toBe(" ");
});

test("a double tap plays the word once", async () => {
  const app = serverPage();
  await button("go").dblClick();
  app.run();
  await expect.poll(() => app.pressed).toEqual(["go"]);
});

test("after two taps on two words only the last one plays", async () => {
  const app = serverPage();
  await button("go").click();
  await button("eat").click();
  expect([fillOf("go"), fillOf("eat")]).toEqual([undefined, ""]);
  app.run();
  await expect.poll(() => app.pressed).toEqual(["eat"]);
});

test.each(["Back", "More"])("a tap on %s takes the early tap back", async (name) => {
  const app = serverPage();
  await button("go").click();
  await page.getByText(name).click();
  expect(fillOf("go")).toBeUndefined();
  app.run();
  await app.isRunning();
  expect(app.pressed).toEqual([]);
});

test("a tap on a link, on another button or beside them plays nothing", async () => {
  const app = serverPage();
  for (const name of ["Back", "More", "Words"]) await page.getByText(name, { exact: true }).click();
  app.run();
  await app.isRunning();
  expect(app.pressed).toEqual([]);
});

test("a page that asks something first forgets the tap", async () => {
  const app = serverPage();
  await button("go").click();
  app.run(false);
  await app.isRunning();
  expect([app.pressed, fillOf("go")]).toEqual([[], undefined]);
});

test("a tap once the app runs plays the word once", async () => {
  const app = serverPage();
  app.run();
  await app.isRunning();
  await button("go").click();
  expect([app.pressed, document.earlyTap]).toEqual([["go"], undefined]);
});

interface ServerPage {
  readonly pressed: readonly string[];
  readonly run: (mayPlay?: boolean) => void;
  readonly isRunning: () => Promise<void>;
}

/** The HTML of a page as the server sends it. Its buttons work only after `run`. */
function serverPage(): ServerPage {
  const { dataset } = document.documentElement;
  dataset["hydrated"] = "false";
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Words mayPlay={undefined} onPress={() => {}} />);
  document.body.append(container);
  const pressed: string[] = [];
  let root: Root | undefined;
  onTestFinished(() => {
    root?.unmount();
    container.remove();
    delete dataset["hydrated"];
    document.earlyTap = undefined;
  });
  return {
    pressed,
    run(mayPlay = true) {
      root = hydrateRoot(
        container,
        <Words mayPlay={mayPlay} onPress={(name) => pressed.push(name)} />,
      );
    },
    isRunning: () => expect.poll(() => dataset["hydrated"]).toBe("true"),
  };
}

interface WordsProps {
  readonly mayPlay: boolean | undefined;
  readonly onPress: (name: string) => void;
}

function Words({ mayPlay, onPress }: WordsProps) {
  useEarlyTap(mayPlay);
  return (
    <main ref={markRunning}>
      <a href="#back">Back</a>
      <p>Words</p>
      {["go", "eat"].map((name) => (
        <div key={name}>
          <span className="word-row-fill" />
          <button type="button" data-practice="" onClick={() => onPress(name)}>
            {name}
          </button>
        </div>
      ))}
      <button type="button" data-practice="" onClick={() => onPress("Play all")}>
        Play all
      </button>
      <button type="button">More</button>
    </main>
  );
}

function markRunning(): void {
  document.documentElement.dataset["hydrated"] = "true";
}

function button(name: string) {
  return page.getByRole("button", { name, exact: true });
}

function fillOf(name: string): string | undefined {
  const fill = button(name).element().previousElementSibling;
  return fill instanceof HTMLElement ? fill.dataset["on"] : "no ground";
}

function styleOf(name: string): string | undefined {
  const element = button(name).element();
  return element instanceof HTMLElement
    ? `${element.style.scale} ${element.style.opacity}`
    : undefined;
}
