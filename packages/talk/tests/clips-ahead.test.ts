import { describe, expect, test } from "vitest";
import { clipsAhead, startEvening, startOneMore, type TalkLibrary } from "../index.ts";
import { street } from "../street.ts";
import { chanceOf, libraryOf, memoryOf, of, play, recordBefore, visit, worldOf } from "./world.ts";

const afterTheLast = street.evenings.length + 1;

describe("every clip of the next visit is known ahead, whatever chance says", () => {
  const memory = memoryOf(
    { hello: 1, "stop-here": 2, "order-khao-soi": 2, "eaten-already": 2, delicious: 4 },
    ["eaten-already", "order-khao-soi", "stop-here", "not-spicy", "hello"],
  );
  const learnNow = ["gecko-in-my-room"];
  const visitsBefore = [...street.evenings.map((one) => one.evening), afterTheLast].map(
    (evening) => {
      const before = {
        record: recordBefore(evening),
        world: worldOf({ evening, memory }),
        learnNow,
      };
      const clips = clipsAhead(before).map(({ line, voice }) => `${voice} ${line}`);
      return { before, ahead: new Set(clips) };
    },
  );

  test.each([1, 3, 6] as const)("when it takes %s min", (minutes) => {
    for (const { before, ahead } of visitsBefore) {
      for (const chance of [0, 0.15, 0.35, 0.55, 0.75, 0.95]) {
        const random = chanceOf(chance, 0.5, 0.99 - chance);
        for (const start of [startEvening, startOneMore]) {
          const played = play(start({ ...before, minutes, random }));
          const clips = played.moments.flatMap((moment) => [
            ...moment.told.flatMap((one) => (one.is === "voice" ? [one.clip] : [])),
            ...("clip" in moment && moment.clip !== undefined ? [moment.clip] : []),
            ...(moment.kind === "speak"
              ? [
                  { line: moment.line, voice: "female" as const },
                  ...(moment.toChoose ?? []).map(({ clip }) => clip),
                ]
              : []),
            ...(moment.kind === "choice" ? moment.options.flatMap(({ hear }) => hear ?? []) : []),
          ]);
          const unknown = clips.filter(({ line, voice }) => !ahead.has(`${voice} ${line}`));
          expect(unknown).toEqual([]);
          expect(clips.length).toBeGreaterThan(1);
        }
      }
    }
  });
});

test("without a signal, and with nothing but these clips, the story still says what stays open", () => {
  const memory = memoryOf({ hello: 1, "stop-here": 2, delicious: 4 }, ["stop-here", "hello"]);
  for (const { evening, opens } of street.evenings.slice(0, -1)) {
    const world = worldOf({ evening, memory });
    const record = recordBefore(evening);
    const stored = new Set(clipsAhead({ record, world }).map(({ line, voice }) => voice + line));
    const all = libraryOf();
    const library: TalkLibrary = {
      ...all,
      lengthOf: (clip) => (stored.has(clip.voice + clip.line) ? all.lengthOf(clip) : undefined),
    };
    const question = opens === "nothing" ? undefined : opens.question;
    for (const minutes of [1, 3, 6] as const) {
      const played = visit({ record, minutes, world: { ...world, library } });
      expect([evening, of(played, "done")[0]?.question]).toEqual([evening, question]);
    }
  }
});
