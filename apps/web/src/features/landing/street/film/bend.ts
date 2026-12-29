import { designTokens, toneStrokeCurve, type ToneStrokePoint } from "@streetthai/ui";
import type { StreetContent } from "../street-content.ts";
import { find, findAll } from "./film-error.ts";
import { blended, colourOf, written, type Light } from "./light.ts";
import { mix, passed } from "./numbers.ts";
import { show } from "./placing.ts";
import { farToneHeight } from "./tone-stroke.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface BendOptions {
  readonly page: HTMLElement;
  readonly street: StreetContent;
  readonly wardrobe: Wardrobe;
  readonly light: Light;
}

export function createBend({
  page,
  street,
  wardrobe,
  light,
}: BendOptions): (share: number, time: number, hasPulled: boolean) => void {
  const scene = find<HTMLElement>(page, "#street-tone");
  const word = find<HTMLElement>(scene, ".bent-word");
  const [svg, path] = [find<SVGSVGElement>(word, "svg"), find(word, "path")];
  const [farWord, nearWord] = [
    find<HTMLElement>(word, ".far-word"),
    find<HTMLElement>(word, ".near-word"),
  ];
  const [ball, hint] = [find<HTMLElement>(word, ".handle"), find<HTMLElement>(word, ".hint")];
  const picks = findAll<HTMLElement>(scene, ".pick");
  const [start, bend, end] = toneStrokeCurve(
    street.lines.near.said.syllables[0]?.tone ?? "falling",
  );
  const strokeTop = 1.5 * Number.parseFloat(getComputedStyle(word).fontSize);
  const { clientWidth: width, clientHeight: height } = svg;
  return (share, time, hasPulled) => {
    const bent = ({ x, y }: ToneStrokePoint) => ({ x, y: mix(farToneHeight, y, share) });
    const [from, middle, to] = [start, bend, end]
      .map(bent)
      .map(({ x, y }) => `${x.toFixed(4)} ${y.toFixed(4)}`);
    const colour = written(blended(midTone, fallingTone, passed(share, 0.38, 0.62)));
    const isNear = share >= 0.5;
    wardrobe.attribute(path, "d", `M${from}Q${middle} ${to}`);
    wardrobe.attribute(path, "stroke", colour);
    for (const text of [farWord, nearWord]) wardrobe.style(text, "color", colour);
    wardrobe.style(farWord, "visibility", isNear ? "hidden" : "");
    wardrobe.style(nearWord, "visibility", isNear ? "" : "hidden");
    const last = bent(end);
    const place = `translate(${(width * last.x).toFixed(1)}px,${(strokeTop + height * last.y).toFixed(1)}px)`;
    wardrobe.style(ball, "transform", place);
    wardrobe.style(ball, "--ground", written(light.skyAt(time)));
    for (const pick of picks)
      wardrobe.attribute(pick, "aria-pressed", `${(pick.dataset["to"] === "near") === isNear}`);
    show(wardrobe, hint, !hasPulled && share < 0.03);
  };
}

const { tone } = designTokens.light;

const [midTone, fallingTone] = [colourOf(tone.mid), colourOf(tone.falling)];
