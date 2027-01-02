import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, onTestFinished, test } from "vitest";
import { ShelfAct } from "../src/features/shelf/shelf-act.tsx";
import type { ShelfPose } from "../src/features/shelf/shelf-drawing.tsx";
import type { ShelfWord } from "../src/features/shelf/shelf-word.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";

const words = ["not", "too-much", "not-yet", "already"] as const satisfies readonly ShelfWord[];

test.each(words)(
  "“%s” stands while the voice speaks, acts once after it, and comes to rest",
  (word) => {
    const { show, motion, picture } = mount(word);
    show("waits");
    const waiting = picture();
    expect(motion.running).toBe(false);
    show("acts");
    pass(motion, 300);
    expect(picture()).not.toEqual(waiting);
    pass(motion, 6000);
    expect(motion.running).toBe(false);
    const end = picture();
    show("acts");
    expect([motion.running, picture()]).toEqual([false, end]);
  },
);

test.each(words)("the pictures of “%s” come late, and it still acts from its start", (word) => {
  const late = mount(word);
  late.show("acts");
  const calm = mount(word);
  calm.show("waits");
  expect(late.picture()).toEqual(calm.picture());
  calm.show("acts");
  for (const { motion } of [late, calm]) pass(motion, 6000);
  expect(late.picture()).toEqual(calm.picture());
});

test.each(words)("with less motion “%s” is one still picture from the start", (word) => {
  const { show, motion, picture } = mount(word, new FakeRideMotion(true));
  show("still");
  expect(motion.running).toBe(false);
  const waiting = mount(word);
  waiting.show("waits");
  expect(picture()).not.toEqual(waiting.picture());
});

test("the thing that is sent back lies farther away, and the cat doesn't touch it any more", () => {
  const { show, motion, at } = mount("not");
  show("waits");
  expect(at("thing")).toBe(43);
  show("acts");
  pass(motion, 6000);
  expect(at("thing")).toBe(76);
});

test("the leg of the table breaks after the last thing has landed, and everything lies on the floor", () => {
  const { show, motion, drawing } = mount("too-much");
  const last = () => drawing().querySelector('[data-stands="pile-14"]')?.getAttribute("opacity");
  const leg = () => drawing().querySelector('[data-stands="leg"]')?.getAttribute("transform");
  show("waits");
  expect([last(), leg()]).toEqual(["0", "translate(211 100) rotate(0.00)"]);
  show("acts");
  pass(motion, 600);
  expect([last(), leg()]).toEqual(["1", "translate(211 100) rotate(0.00)"]);
  pass(motion, 5000);
  expect(leg()).toBe("translate(211 100) rotate(84.00)");
});

test("the egg is whole until the cat looks away", () => {
  const { show, motion, drawing } = mount("already");
  const seen = () =>
    ["whole", "half", "cap", "young"].map((name) =>
      drawing().querySelector(`[data-stands="${name}"]`)?.getAttribute("opacity"),
    );
  show("waits");
  expect(seen()).toEqual(["1", "0", "0", "0"]);
  show("acts");
  pass(motion, 500);
  expect(seen()).toEqual(["1", "0", "0", "0"]);
  pass(motion, 500);
  expect(seen()).toEqual(["0", "1", "1", "1"]);
});

function mount(word: ShelfWord, motion = new FakeRideMotion()) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(() => {
    root.unmount();
    host.remove();
  });
  const drawing = () => {
    const svg = host.querySelector("svg");
    if (svg === null) throw new Error("no drawing");
    return svg;
  };
  return {
    motion,
    drawing,
    show: (pose: ShelfPose) =>
      flushSync(() =>
        root.render(<ShelfAct word={word} thing={undefined} pose={pose} motion={motion} />),
      ),
    picture: () =>
      [...drawing().querySelectorAll("[data-part], [data-stands]")].map(
        (part) => `${part.getAttribute("transform")} ${part.getAttribute("opacity")}`,
      ),
    at: (name: string) =>
      drawing().querySelector<SVGGElement>(`[data-stands="${name}"]`)?.transform.baseVal[0]?.matrix
        .e,
  };
}

/** Draws the frames of so many ms. */
function pass(motion: FakeRideMotion, ms: number): void {
  for (let done = 0; done < ms; done += 20) motion.advance(20);
}
