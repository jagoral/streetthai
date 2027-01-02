import { wordPictures } from "@streetthai/content/word-pictures";
import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, onTestFinished, test } from "vitest";
import { MovingPicture } from "../src/features/words/moving/moving-picture.tsx";
import { eveningWords } from "../src/features/words/moving/evening-words.tsx";
import type { PictureState } from "../src/features/words/moving/use-picture-step.ts";
import { loadWordPicture } from "../src/features/words/moving/word-pictures.ts";
import {
  finishMovements,
  movements,
  picture,
  setMotion,
  useMovingPictures,
} from "./moving-pictures-harness.tsx";
import { boxOf } from "./screen-checks.ts";

useMovingPictures("word-pictures-test");

test("the file of every word that a line can show has its drawing and its styles", async () => {
  const names = [...new Set(wordPictures.map(([name]) => name))];
  const loaded = await Promise.all(
    names.map(async (name) => [name, await loadWordPicture(name)] as const),
  );
  const missing = loaded.filter(
    ([name, file]) => file?.drawings[name] === undefined || file.styles === "",
  );
  expect(missing.map(([name]) => name)).toEqual([]);
});

test.each(Object.entries(eveningWords.drawings))(
  "the picture of %s stands until the voice, moves once in both steps, and rests whole in its frame",
  async (name, drawing) => {
    await setMotion("no-preference");
    const show = mount(name, drawing);
    for (const step of [1, 2] as const) {
      show({ step: step === 1 ? 0 : 1, next: step });
      expect(movements(), `before step ${step}`).toEqual([]);
      show({ step, next: undefined });
      expect(movements(), `step ${step}`).not.toEqual([]);
      finishMovements();
      expect(movements(), `after step ${step}`).toEqual([]);
      expect(shapesOutside(), `step ${step}`).toEqual([]);
    }
  },
);

test.each(Object.entries(eveningWords.drawings))(
  "with less motion the picture of %s stands still where its step ends",
  async (name, drawing) => {
    await setMotion("reduce");
    const show = mount(name, drawing);
    const seen = new Set<string>();
    for (const step of [0, 1, 2] as const) {
      show({ step, next: undefined });
      expect(movements()).toEqual([]);
      seen.add(places());
    }
    expect(seen.size).toBe(3);
  },
);

function mount(name: string, drawing: ComponentType) {
  const host = document.createElement("div");
  host.style.width = "332px";
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(() => {
    root.unmount();
    host.remove();
  });
  return (state: PictureState) =>
    flushSync(() =>
      root.render(
        <div data-picture={name}>
          <style>{eveningWords.styles}</style>
          <MovingPicture drawing={drawing} timing={undefined} state={state} />
        </div>,
      ),
    );
}

function places(): string {
  return [...document.querySelectorAll(`${picture} [class^="act-"]`)]
    .map((part) => {
      const { transform, opacity } = getComputedStyle(part);
      return `${transform} ${opacity}`;
    })
    .join("\n");
}

function shapesOutside(): readonly string[] {
  const frame = document.querySelector(picture);
  if (frame === null) throw new Error("no picture");
  const edge = boxOf(frame);
  return [...frame.querySelectorAll(":is(path, rect, circle, ellipse):not(.moving-shadow)")]
    .filter((shape) => shape.checkVisibility({ opacityProperty: true }))
    .filter((shape) => {
      const { left, right, top, bottom } = boxOf(shape);
      return (
        left < edge.left - 1 ||
        right > edge.right + 1 ||
        top < edge.top - 1 ||
        bottom > edge.bottom + 1
      );
    })
    .map((shape) => shape.outerHTML);
}
