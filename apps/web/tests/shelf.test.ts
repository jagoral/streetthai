import { whoActsIn } from "@streetthai/talk/acts";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import {
  afterShelfEvent,
  shelfAtRest,
  type ShelfEvent,
} from "../src/features/shelf/shelf-play.tsx";
import { drawnThings } from "../src/features/shelf/things.tsx";

const after = (...events: readonly ShelfEvent[]) => events.reduce(afterShelfEvent, shelfAtRest);
const play = (line: string) => ({ type: "play", line }) as const;
const heard = (line: string) => ({ type: "heard", line }) as const;
const stop = (line: string) => ({ type: "stop", line }) as const;

test("a line may act once its own voice has ended", () => {
  expect(after(play("a"))).toMatchObject({ line: "a", isHeard: false });
  expect(after(play("a"), heard("a"))).toMatchObject({ line: "a", isHeard: true });
  expect(after(play("a"), play("b"), heard("a"))).toMatchObject({ line: "b", isHeard: false });
});

test("the last tap wins, also when the line before is told to stop after it", () => {
  expect(after(play("a"), play("b"), stop("a"))).toMatchObject({ line: "b", isHeard: false });
  expect(after(play("a"), stop("a"))).toMatchObject({ line: undefined });
  expect(after(play("a"), heard("a"), { type: "rest" })).toMatchObject({ line: undefined });
});

test("the same line begins from its start each time", () => {
  const turns = [after(play("a")), after(play("a"), heard("a"), play("a"))].map((one) => one.turn);
  expect(turns).toEqual([1, 2]);
});

test("each thing that a phrase is offered or has too much of is drawn", () => {
  const { phrases } = createContentCatalog("user-testing", committedLibrary);
  const things = phrases.flatMap(({ id }) => {
    const who = whoActsIn(id);
    const word = who?.does?.[0];
    return (word === "not" || word === "too-much") && who?.with !== undefined ? [who.with] : [];
  });
  expect(things).toContain("chilli");
  expect(things.filter((thing) => !drawnThings().includes(thing))).toEqual([]);
});
