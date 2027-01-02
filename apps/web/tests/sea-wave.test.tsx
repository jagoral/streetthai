import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SeaWave } from "../src/features/acts/sea/sea-wave.tsx";
import { WaveAfterVoice } from "../src/features/my-days/wave-after-voice.tsx";
import { streetPictureFiles } from "../src/features/street-pictures/pictures/files.ts";
import { mountTalk, talkWorld, useTalkPage } from "./talk-harness.tsx";

useTalkPage();

const nothing = () => undefined;

/** Everything that a drawing is made of: its outlines and its colours, each once. */
function inkOf(svg: string): ReadonlySet<string> {
  const outlines = [...svg.matchAll(/\sd="([^"]+)"/g)].map(([, d = ""]) => withoutSpaces(d));
  const colours = [...svg.matchAll(/#[0-9a-f]{6}/g)].map(([colour]) => colour);
  return new Set([...outlines, ...colours]);
}

/** The export leaves out every space that a number doesn't need. */
function withoutSpaces(outline: string): string {
  return (outline.match(/[a-z]|-?\d*\.?\d+/gi) ?? [])
    .map((one) => (/\d/.test(one) ? String(Number(one)) : one))
    .join(" ");
}

test("the wave is drawn over the same sea and the same tortoise that the still picture has", async () => {
  const { clock } = talkWorld();
  const wave = inkOf(
    renderToStaticMarkup(
      <SeaWave
        clock={clock}
        isHushed={false}
        onOver={nothing}
        viewBox="0 0 72 64"
        preserveAspectRatio="xMidYMid slice"
      />,
    ),
  );
  const file = await (await fetch(streetPictureFiles["days/sea"]["small-72"])).text();
  const still = inkOf(file);
  expect(still.size).toBeGreaterThan(20);
  expect([...still].filter((one) => !wave.has(one))).toEqual([]);
});

test("with less motion the sea stays a still picture, also after the voice", () => {
  const world = talkWorld(true);
  mountTalk(world, () => (
    <div style={{ position: "relative", height: 240 }}>
      <WaveAfterVoice name="days/sea" heard="over" clock={world.clock} />
    </div>
  ));
  expect([world.clock.running, document.querySelector('[data-slot="sea-wave"]')]).toEqual([
    false,
    null,
  ]);
});
