import { designTokens, toneStrokeCurve, type ToneStrokePoint } from "@streetthai/ui";
import { find, findAll } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { blended, colourOf, darker, contrastLuminance, written } from "../light.ts";
import { clamp, mix, passed, travelled } from "../numbers.ts";
import { open, show } from "../placing.ts";
import type { Studio } from "../studio.ts";
import { farToneHeight } from "../tone-stroke.ts";

export function createToneScene(studio: Studio): Scene {
  const { page, room, times, light, wardrobe, visitor } = studio;
  const { driver, far, near, door } = times.moments;
  const scene = find<HTMLElement>(page, "#street-tone");
  const parts = findAll<HTMLElement>(scene, ":scope > *");
  const picks = findAll<HTMLElement>(scene, ".pick");
  const hint = find<HTMLElement>(scene, ".hint");
  const bend = createBend(studio);
  return ({ time }) => {
    open(wardrobe, scene, time >= driver[1] && time < near[1]);
    const isOn = time > driver[1] + 0.4 && time < near[1] - 0.1;
    for (const part of parts) show(wardrobe, part, isOn);
    if (time <= driver[1] || time >= door[0]) return;
    wardrobe.style(scene, "--pale", paleOn(contrastLuminance(light.skyAt(time))));
    const nearer = travelled(passed(time, far[1], near[0]));
    const isNear = nearer > 0.5;
    if (isNear) visitor.hasPulled = true;
    bend(nearer);
    for (const pick of picks)
      wardrobe.attribute(pick, "aria-pressed", `${(pick.dataset["to"] === "near") === isNear}`);
    const isAtStart = room.isPhone ? nearer < 0.3 : nearer === 0;
    show(wardrobe, hint, !visitor.hasPulled && isAtStart && time > far[0] - 0.06);
    open(wardrobe, hint, room.isPhone || nearer <= 0.03);
  };
}

export function paleOn(sky: number): string {
  return written(darker([91, 112, 140], clamp((sky / 4.65 - 0.05) / 0.158) ** 0.5));
}

function createBend({ page, street, wardrobe }: Studio): (share: number) => void {
  const word = find<HTMLElement>(page, "#street-tone .bent-word");
  const [svg, path] = [find<SVGSVGElement>(word, "svg"), find(word, "path")];
  const [farWord, nearWord] = [
    find<HTMLElement>(word, ".far-word"),
    find<HTMLElement>(word, ".near-word"),
  ];
  const ball = find<HTMLElement>(word, ".handle");
  const [start, bend, end] = toneStrokeCurve(
    street.lines.near.said.syllables[0]?.tone ?? "falling",
  );
  const strokeTop = 1.5 * Number.parseFloat(getComputedStyle(word).fontSize);
  const { clientWidth: width, clientHeight: height } = svg;
  return (share) => {
    const bent = ({ x, y }: ToneStrokePoint) => ({ x, y: mix(farToneHeight, y, share) });
    const [from, middle, to] = [start, bend, end]
      .map(bent)
      .map(({ x, y }) => `${x.toFixed(4)} ${y.toFixed(4)}`);
    const colour = written(blended(midTone, fallingTone, passed(share, 0.38, 0.62)));
    wardrobe.attribute(path, "d", `M${from}Q${middle} ${to}`);
    wardrobe.attribute(path, "stroke", colour);
    for (const text of [farWord, nearWord]) wardrobe.style(text, "color", colour);
    wardrobe.style(farWord, "visibility", share < 0.5 ? "" : "hidden");
    wardrobe.style(nearWord, "visibility", share < 0.5 ? "hidden" : "");
    const last = bent(end);
    const place = `translate(${(width * last.x).toFixed(1)}px,${(strokeTop + height * last.y).toFixed(1)}px)`;
    wardrobe.style(ball, "transform", place);
  };
}

const { tone } = designTokens.light;

const [midTone, fallingTone] = [colourOf(tone.mid), colourOf(tone.falling)];
