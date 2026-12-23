import { describe, expect, test } from "vitest";
import { zoomText } from "./zoom-text.ts";
import {
  phrases,
  running,
  flight,
  hop,
  mountCard,
  playButton,
  sound,
  playTo,
  timingOf,
  momentAt,
  expectPhase,
  slot,
  rowTop,
  wordOffsets,
  wordBoxes,
  centreOf,
  distance,
  expectOffWords,
  strokePoints,
  useRidePage,
} from "./ball-ride-harness.tsx";

useRidePage();

describe("the ball never crosses a word and the words never move", () => {
  test.each([1, 1.5, 2])("at zoom %s, in every phrase of the pack", async (zoom) => {
    await zoomText(zoom);
    for (const card of phrases) {
      const { audio, motion, line, unmount } = await mountCard(card);
      window.scrollTo(0, document.documentElement.scrollHeight);
      playButton().click();
      await expectPhase("waiting");
      const words = wordBoxes();
      const layout = wordOffsets();
      sound({ audio, motion, line });
      await expectPhase("leaving");
      const strokes = line.syllables.map((_, index) => strokePoints(index));
      const tops = line.syllables.map((_, index) => rowTop(index));
      const ball = slot("ball");
      const { starts, length } = timingOf(line);
      const strays: string[] = [];
      for (let position = running; position < length; position += 0.02) {
        playTo({ audio, motion, line, position });
        const { index } = momentAt(line, position);
        const near = strokes.slice(Math.max(0, index - 1), index + 1).flat();
        const newRow = index > 0 && tops[index] !== tops[index - 1];
        const landed = position > (starts[index] ?? 0) + hop;
        const centre = centreOf(ball);
        const gap = Math.min(...near.map((point) => distance(centre, point)));
        if ((newRow || landed) && gap > 4 * zoom) {
          strays.push(`${card.id} on ${index} at ${position.toFixed(2)}`);
        }
      }
      await expectPhase("riding");
      expect(strays).toEqual([]);

      audio.finish();
      await expectPhase("returning");
      for (let time = 0; time < flight; time += 20) {
        motion.advance(20);
        if (time > 60) expectOffWords(words, `${card.id} flying home at ${time}`);
      }
      expect(wordOffsets()).toEqual(layout);
      unmount();
    }
  });
});
