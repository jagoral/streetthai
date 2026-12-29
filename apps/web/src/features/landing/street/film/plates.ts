import type { Box } from "./drawing.ts";
import type { Sample } from "./scene-map.ts";
import { withoutRepeats, type Pose, type Track, type TrackFrame } from "./tracks.ts";

export interface Thing {
  readonly name: string;
  readonly markup: string;
  readonly box: Box;
  readonly home?: number;
  readonly hasAct?: boolean;
  readonly isFine?: boolean;
  placeAt(time: number): Pose | undefined;
}

export interface Plate extends Track {
  readonly thing: string;
  readonly holder: HTMLElement;
  readonly turner: HTMLElement;
  readonly from: number;
  readonly to: number;
}

export interface CutOptions {
  readonly samples: readonly Sample[];
  readonly view: ViewSize;
  readonly act: ActSpan;
  readonly pixelRatio: number;
}

export interface ActSpan {
  readonly scene: number;
  readonly comes: number;
  readonly leaves: number;
}

export interface ViewSize {
  readonly width: number;
  readonly height: number;
}

export function cutPlates(thing: Thing, options: CutOptions): readonly Plate[] {
  const { samples, view, act, pixelRatio } = options;
  const detail = thing.isFine === true ? 1 : Math.min(1, enoughPixels / pixelRatio);
  const moved = thing.hasAct === true ? movedBy(thing, act, act.leaves) : standing;
  const seen = samples.map((sample): Seen => {
    const place = thing.placeAt(sample.time) ?? nowhere;
    const pose = sample.at > act.scene ? takenBack(place, moved) : place;
    const isActing = thing.hasAct === true && sample.at === act.scene;
    const places = isActing ? placesInAct(thing, act) : [place];
    const parts = places.flatMap((one) => partInView(thing.box, one, view) ?? []);
    return { sample, pose, part: parts.length > 0 ? unionOf(parts) : undefined };
  });
  const runs = runsOf(seen);
  const home = runs.findIndex((run) => run.some(({ sample }) => sample.at === thing.home));
  return runs.map((run, index) => {
    const isLast = index === runs.length - 1;
    const follows = runs[index + 1]?.[0]?.sample.at === run.at(-1)?.sample.at;
    return drawPlate({
      thing,
      run,
      view,
      detail,
      isHome: index === home,
      hasNext: !isLast && follows,
    });
  });
}

export interface Moved {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
}

export function movedBy(thing: Thing, { comes }: ActSpan, time: number): Moved {
  const [from, to] = [thing.placeAt(comes), thing.placeAt(time)];
  if (from === undefined || to === undefined) return standing;
  return { x: to.x - from.x, y: to.y - from.y, turn: to.turn - from.turn };
}

interface Seen {
  readonly sample: Sample;
  readonly pose: Pose;
  readonly part: Part | undefined;
}

interface Part {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const largestZoomInOnePlate = 2.4;
const largestPlate = 3;
const enoughPixels = 2;

function placesInAct(thing: Thing, { comes, leaves }: ActSpan): readonly Pose[] {
  return Array.from(
    { length: 25 },
    (_, step) => thing.placeAt(comes + ((leaves - comes) * step) / 24) ?? nowhere,
  );
}

const standing: Moved = { x: 0, y: 0, turn: 0 };

function takenBack(pose: Pose, { x, y, turn }: Moved): Pose {
  return { ...pose, x: pose.x - x, y: pose.y - y, turn: pose.turn - turn };
}

const nowhere: Pose = { x: 0, y: 0, turn: 0, scale: 1, opacity: 0 };

function runsOf(seen: readonly Seen[]): readonly (readonly Seen[])[] {
  const runs: Seen[][] = [];
  let run: Seen[] = [];
  let [least, most] = [Number.POSITIVE_INFINITY, 0];
  const close = () => {
    if (run.some(({ part }) => part !== undefined)) runs.push(run);
    run = [];
    [least, most] = [Number.POSITIVE_INFINITY, 0];
  };
  for (const [index, one] of seen.entries()) {
    const isSeenSoon = one.part !== undefined || seen[index + 1]?.part !== undefined;
    const wasSeen = seen[index - 1]?.part !== undefined;
    if (!isSeenSoon && !wasSeen) {
      close();
      continue;
    }
    const { scale } = one.pose;
    if (Math.max(most, scale) / Math.min(least, scale) > largestZoomInOnePlate && run.length > 1) {
      const last = run.at(-1);
      close();
      if (last !== undefined) {
        run = [last];
        [least, most] = [last.pose.scale, last.pose.scale];
      }
    }
    run.push(one);
    [least, most] = [Math.min(least, scale), Math.max(most, scale)];
  }
  close();
  return runs;
}

interface PlateOptions {
  readonly thing: Thing;
  readonly run: readonly Seen[];
  readonly view: ViewSize;
  readonly detail: number;
  readonly isHome: boolean;
  readonly hasNext: boolean;
}

function drawPlate({ thing, run, view, detail, isHome, hasNext }: PlateOptions): Plate {
  const crop = unionOf(run.flatMap(({ part }) => (part === undefined ? [] : [part])));
  const sharpness = detail * sharpnessOf(run, crop, view);
  const [holder, element, turner] = [newBox("act"), newBox("plate"), newBox("act")];
  holder.dataset["thing"] = thing.name;
  holder.append(element);
  element.append(turner);
  const [left, top] = [Math.floor(crop.left * sharpness), Math.floor(crop.top * sharpness)];
  const [right, bottom] = [Math.ceil(crop.right * sharpness), Math.ceil(crop.bottom * sharpness)];
  const box = { left, top, width: right - left, height: bottom - top };
  const seen = Object.values(box).map((side) => side / sharpness);
  const markup = renamed(thing.markup, isHome ? "" : `-${thing.name}-${plateCount++}`);
  turner.innerHTML = `<svg viewBox="${seen.join(" ")}" style="${sidesOf(box)}" aria-hidden="true">${markup}</svg>`;
  const first = run[0]?.sample.at ?? 0;
  const last = run.at(-1)?.sample.at ?? first;
  const frames = run.map(({ sample: { at }, pose }): TrackFrame => ({
    ...pose,
    at,
    scale: pose.scale / sharpness,
  }));
  return {
    thing: thing.name,
    holder,
    element,
    turner,
    frames: withoutRepeats(closed(frames, hasNext)),
    from: first,
    to: last,
  };
}

function sidesOf(box: Readonly<Record<string, number>>): string {
  return Object.entries(box)
    .map(([side, length]) => `${side}:${length}px`)
    .join(";");
}

function newBox(className: string): HTMLElement {
  const element = document.createElement("div");
  element.className = className;
  return element;
}

const blink = 0.004;

let plateCount = 0;

function closed(frames: readonly TrackFrame[], hasNext: boolean): readonly TrackFrame[] {
  const [first, last] = [frames[0], frames.at(-1)];
  if (first === undefined || last === undefined) return frames;
  const before = first.at > 0 ? [{ ...first, at: first.at - blink, opacity: 0 }] : [];
  const after = hasNext || last.opacity > 0 ? [{ ...last, at: last.at + blink, opacity: 0 }] : [];
  return [...before, ...frames, ...after];
}

function sharpnessOf(run: readonly Seen[], crop: Part, view: ViewSize): number {
  const scales = run.map(({ pose }) => pose.scale);
  const atRest = run
    .filter(({ sample: { at }, part }) => Number.isInteger(at) && part !== undefined)
    .map(({ pose }) => pose.scale);
  const wanted = Math.max(...(atRest.length > 0 ? atRest : scales));
  const area = (crop.right - crop.left) * (crop.bottom - crop.top);
  const most = Math.sqrt((largestPlate * view.width * view.height) / area);
  return Math.min(wanted, most);
}

function partInView(
  box: Box,
  { x, y, turn, scale, opacity }: Pose,
  view: ViewSize,
): Part | undefined {
  if (opacity <= 0) return undefined;
  const angle = (-turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const margin = 0.04 * view.width;
  const corners = [
    [-margin, -margin],
    [view.width + margin, -margin],
    [-margin, view.height + margin],
    [view.width + margin, view.height + margin],
  ].map(([left = 0, top = 0]) => {
    const [across, down] = [(left - x) / scale, (top - y) / scale];
    return { x: across * cos - down * sin, y: across * sin + down * cos };
  });
  const seen = {
    left: Math.max(box.x, Math.min(...corners.map((corner) => corner.x))),
    top: Math.max(box.y, Math.min(...corners.map((corner) => corner.y))),
    right: Math.min(box.x + box.width, Math.max(...corners.map((corner) => corner.x))),
    bottom: Math.min(box.y + box.height, Math.max(...corners.map((corner) => corner.y))),
  };
  return seen.left < seen.right && seen.top < seen.bottom ? seen : undefined;
}

function unionOf(parts: readonly Part[]): Part {
  return {
    left: Math.min(...parts.map(({ left }) => left)),
    top: Math.min(...parts.map(({ top }) => top)),
    right: Math.max(...parts.map(({ right }) => right)),
    bottom: Math.max(...parts.map(({ bottom }) => bottom)),
  };
}

function renamed(markup: string, suffix: string): string {
  return markup
    .replaceAll(/ id="([^"]+)"/g, ` id="$1${suffix}" data-id="$1"`)
    .replaceAll(/url\(#([^)]+)\)/g, `url(#$1${suffix})`)
    .replaceAll(/href="#([^"]+)"/g, `href="#$1${suffix}"`);
}
