import { expect, test } from "vitest";
import { page } from "vitest/browser";
import {
  afterTableEvent,
  emptyTable,
  type Act,
  type TableEvent,
  type TablePose,
} from "../src/features/acts/acts.ts";
import { MangoTable } from "../src/features/acts/mango-table.tsx";
import { TableStage } from "../src/features/acts/table-stage.ts";
import {
  expectStill,
  mountTalk,
  pass,
  talkWorld,
  useTalkPage,
  type TalkWorld,
} from "./talk-harness.tsx";

useTalkPage();

const line = ["like", "a-lot", "nod"] as const;
/** The line says it, or after the line a tap on the word. */
const says = (act: Act): TableEvent => ({ type: "reach", acts: line, word: wordOf(act) });
const taps = (act: Act): TableEvent => ({ type: "tap", acts: line, word: wordOf(act) });
const sendsBack: TableEvent = { type: "answer", act: "not" };
const arrives: TableEvent = { type: "arrive" };
const rests: TableEvent = { type: "rest" };

const stories: readonly (readonly [name: string, first: TableEvent[], then: TableEvent])[] = [
  ["“not” while it comes up", [arrives], sendsBack],
  ["“like” while it sends the mango back", [arrives, sendsBack], says("like")],
  ["“a lot” while it takes the mango", [says("like")], says("a-lot")],
  ["a nod while mangoes fall", [says("like"), says("a-lot")], says("nod")],
  ["a tap on “like” while it nods", [says("nod")], taps("like")],
  ["a second tap on “a lot”", [says("nod"), taps("a-lot")], taps("a-lot")],
  ["“like” again while it takes the mango", [arrives, sendsBack, says("like")], taps("like")],
  ["“not” while it holds the mango", [says("like")], sendsBack],
  ["the line from its start while it takes the mango", [says("like")], { type: "begin" }],
  ["a voice while it sends the mango back", [arrives, sendsBack], rests],
];

test.each(stories)("%s: nothing jumps, and it ends as it would without haste", (_, first, then) => {
  const drawing = drawTable();
  const calm = play(drawing, first);
  calm.letPass(9000);
  calm.tell(then);
  calm.letPass(9000);
  const end = calm.places();

  const problems: string[] = [];
  for (let moment = 0; moment < 1900; moment += 95) {
    const hasty = play(drawing, first);
    hasty.letPass(moment);
    const before = hasty.places();
    hasty.tell(then);
    expect(hasty.places()).toEqual(before);
    const way = hasty.letPass(9000);
    if (way >= longestWayInOneFrame)
      problems.push(`${moment} ms: a part went ${way.toFixed(1)} in one frame`);
    if (!hasty.isStill()) problems.push(`${moment} ms: never comes to rest`);
    if (`${hasty.places()}` !== `${end}`) problems.push(`${moment} ms: ends at ${hasty.places()}`);
  }
  expect({ end: `${end}`, problems }).toEqual({ end: `${end}`, problems: [] });
});

test("the cat is behind the table until it comes, and then it asks for no frame any more", () => {
  const { world, tell, drawing } = openTable();
  expectStill(world);
  expect(drawing().dataset["behind"]).toBe("true");
  tell(arrives);
  pass(world, 300);
  expect(drawing().dataset["behind"]).toBe("true");
  pass(world, 6000 - 300);
  expect(drawing().dataset["behind"]).toBe("false");
  expectStill(world);
});

test("one ear twitches a moment after the first act, and never again", () => {
  const { world, tell, drawing } = openTable();
  const ears = () =>
    [...drawing().querySelectorAll('[data-part^="ear-"]')].map((ear) =>
      ear.getAttribute("transform"),
    );
  tell(arrives);
  pass(world, 2600);
  pass(world, 140);
  const twitching = ears();
  pass(world, 3000);
  expect(ears()).not.toEqual(twitching);
  expectStill(world);
  tell(taps("nod"));
  pass(world, 2000);
  expectStill(world);
});

test("a table that comes back to the page shows what stands on it, and nothing acts again", () => {
  const stage = new TableStage();
  stage.show([arrives, sendsBack, says("like"), says("a-lot")].reduce(afterTableEvent, emptyTable));
  const drawing = drawTable();
  stage.drawInto(drawing);
  expect([stage.isStill, drawing.dataset["behind"]]).toEqual([true, "false"]);
});

test("its mouth opens for the largest pile alone, and it smiles again at the next word", () => {
  const { world, tell, drawing } = openTable();
  const isOpen = () => drawing().querySelector('[data-part="oh"]')?.getAttribute("opacity");
  tell(says("nod"));
  const mouths = [1, 2].map(() => {
    tell(taps("a-lot"));
    pass(world, 1600);
    return isOpen();
  });
  tell(taps("nod"));
  pass(world, 100);
  expect([...mouths, isOpen()]).toEqual(["0.00", "1.00", "0.00"]);
});

test("with less motion each state is one still picture", () => {
  const { world, tell, drawing } = openTable(talkWorld(true));
  const pictures = [arrives, sendsBack, says("like"), says("a-lot")].map((event) => {
    tell(event);
    expectStill(world);
    return drawing().innerHTML;
  });
  expect(new Set(pictures).size).toBe(4);
});

test.each([
  ["a phone", 390, 340],
  ["a small phone", 360, 180],
  ["a laptop", 740, 900],
])(
  "on %s the cat and the largest pile stand under the gecko and beside the door",
  async (_, width, height) => {
    await page.viewport(width, height);
    const { world, tell, drawing } = openTable(talkWorld(), { width, height });
    for (const event of [says("nod"), taps("a-lot"), taps("a-lot")]) tell(event);
    pass(world, 4000);
    const box = drawing().getBoundingClientRect();
    const unit = Math.min(box.width / 342, box.height / 262);
    const things = drawing().querySelectorAll('[data-part="head"], [data-slot="fallen-mango"]');
    const { left, top } = {
      left: box.left + (box.width - 342 * unit) / 2,
      top: box.top + (box.height - 262 * unit) / 2,
    };
    for (const thing of things) {
      const at = thing.getBoundingClientRect();
      expect((at.right - left) / unit).toBeLessThan(door);
      expect((at.top - top) / unit).toBeGreaterThan(handOfGecko);
    }
  },
);

/** In units of the drawing. */
const longestWayInOneFrame = 24;
const door = 257;
const handOfGecko = 132;

function wordOf(act: Act): number {
  return line.findIndex((one) => one === act);
}

function drawTable(): SVGSVGElement {
  return openTable().drawing();
}

/** A table that is told what to do, and that draws into this picture. */
function play(drawing: SVGSVGElement, events: readonly TableEvent[]) {
  const stage = new TableStage();
  stage.show(emptyTable);
  let pose: TablePose = emptyTable;
  const tell = (event: TableEvent) => {
    pose = afterTableEvent(pose, event);
    stage.show(pose);
    stage.drawInto(drawing);
  };
  const places = () => placesIn(drawing);
  for (const event of events) tell(event);
  return {
    tell,
    places,
    /** Gives back the longest way that a part went from one frame to the next. */
    letPass(ms: number): number {
      let longest = 0;
      let last = places();
      for (let left = ms; left > 0 && !stage.isStill; left -= frame) {
        stage.advance(Math.min(frame, left));
        stage.drawInto(drawing);
        const now = places();
        longest = Math.max(longest, ...now.map((at, part) => farFrom(at, last[part] ?? at)));
        last = now;
      }
      return longest;
    },
    isStill: () => stage.isStill,
  };
}

const frame = 1000 / 60;

type At = readonly [x: number, y: number];

function placesIn(drawing: SVGSVGElement): readonly At[] {
  const parts = drawing.querySelectorAll<SVGGraphicsElement>(
    '[data-part="head"], [data-part="hips"], [data-part^="paw-"], [data-stands="mango"]',
  );
  return [...parts].map((part) => {
    const matrix = part.transform.baseVal.consolidate()?.matrix;
    return [Number(matrix?.e.toFixed(1)), Number(matrix?.f.toFixed(1))];
  });
}

function farFrom([x, y]: At, [lastX, lastY]: At): number {
  return Math.hypot(x - lastX, y - lastY);
}

function openTable(world: TalkWorld = talkWorld(), size = { width: 342, height: 262 }) {
  let pose: TablePose = emptyTable;
  const part = () => (
    <div data-slot="place" className="relative @container-size" style={size}>
      <MangoTable pose={pose} motion={world.clock} />
    </div>
  );
  const show = mountTalk(world, part);
  return {
    world,
    tell(event: TableEvent) {
      pose = afterTableEvent(pose, event);
      show(part);
    },
    drawing(): SVGSVGElement {
      const found = document.querySelector<SVGSVGElement>('[data-slot="mango-table"]');
      if (found === null) throw new Error("there is no table");
      return found;
    },
  };
}
