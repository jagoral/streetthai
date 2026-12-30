import type { Box } from "./drawing.ts";
import type { Sample } from "./scene-map.ts";
import { rideInside, within } from "./travelling.ts";
import { withoutRepeats, type Pose, type Track, type TrackFrame } from "./tracks.ts";

export interface Thing {
  readonly name: string;
  readonly markup: string;
  readonly box: Box;
  readonly home?: number;
  actAt?(place: number): Pose;
  readonly isFine?: boolean;
  placeAt(time: number): Pose | undefined;
}

export interface Plate extends Track {
  readonly thing: string;
  readonly holder: HTMLElement;
  readonly turner: HTMLElement;
  readonly sharpness: number;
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
  readonly first: number;
  readonly last: number;
}

export interface ViewSize {
  readonly width: number;
  readonly height: number;
}

export function cutPlates(thing: Thing, options: CutOptions): readonly Plate[] {
  const { samples, view, act, pixelRatio } = options;
  const detail = thing.isFine === true ? 1 : Math.min(1, enoughPixels / pixelRatio);
  const acting = thing.actAt?.bind(thing);
  const back = acting && rideInside(acting(act.last), acting(act.first));
  const places = placesOf(thing, samples);
  const seen = samples.map((sample, index): Seen => {
    const place = places[index] ?? nowhere;
    const isPast = sample.at > act.scene && back !== undefined;
    const pose = isPast ? { ...within(place, back), opacity: place.opacity } : place;
    const isActing = acting !== undefined && sample.at === act.scene;
    const shown = isActing ? placesInAct(acting, act) : [place];
    const parts = shown.flatMap((one) => partInView(thing.box, one, view) ?? []);
    const largest = Math.max(...shown.map(({ scale }) => scale));
    return { sample, pose, largest, part: parts.length > 0 ? unionOf(parts) : undefined };
  });
  const runs = runsOf(seen);
  const home = runs.findIndex((run) => run.some(({ sample }) => sample.at === thing.home));
  return runs.map((run, index) => {
    const isLast = index === runs.length - 1;
    const [first, last] = [run[0], run.at(-1)];
    const follows = runs[index + 1]?.[0]?.sample.at === last?.sample.at;
    return drawPlate({
      thing,
      run,
      view,
      detail,
      isHome: index === home,
      hasNext: !isLast && follows,
      before: first && seen[seen.indexOf(first) - 1],
      after: last && seen[seen.indexOf(last) + 1],
    });
  });
}

export function isFarFrom(scene: number, { from, to }: Plate): boolean {
  return to < scene - 0.99 || from > scene + 0.99;
}

interface Seen {
  readonly sample: Sample;
  readonly pose: Pose;
  readonly largest: number;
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

function placesOf(thing: Thing, samples: readonly Sample[]): readonly (Pose | undefined)[] {
  const known = samples.map(({ time }) => thing.placeAt(time));
  return known.map((place, index) => {
    if (place !== undefined) return place;
    const beside = known[index - 1] ?? known[index + 1];
    return beside && { ...beside, opacity: 0 };
  });
}

function placesInAct(actAt: (place: number) => Pose, { first, last }: ActSpan): readonly Pose[] {
  return Array.from({ length: 41 }, (_, step) => actAt(first + ((last - first) * step) / 40));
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
    const scale = one.largest;
    if (Math.max(most, scale) / Math.min(least, scale) > largestZoomInOnePlate && run.length > 1) {
      const last = run.at(-1);
      close();
      if (last !== undefined) {
        run = [last];
        [least, most] = [last.largest, last.largest];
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
  readonly before: Seen | undefined;
  readonly after: Seen | undefined;
}

function drawPlate(options: PlateOptions): Plate {
  const { thing, run, view, detail, isHome, hasNext, before, after } = options;
  const crop = unionOf(run.flatMap(({ part }) => (part === undefined ? [] : [part])));
  const sharpness = detail * sharpnessOf(run, crop, view);
  const [holder, element, turner] = [newBox("act"), newBox("plate"), newBox("act")];
  if (thing.actAt !== undefined) turner.classList.add("acts");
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
  const drawn = (frame: TrackFrame) => ({ ...frame, scale: frame.scale / sharpness });
  const frames = run.map(({ sample: { at }, pose }) => drawn({ ...pose, at }));
  const [start, end] = [run[0], run.at(-1)];
  const early = start && before && drawn(onTheWay(start, before));
  const late = end && after && drawn(onTheWay(end, after));
  return {
    thing: thing.name,
    holder,
    element,
    turner,
    sharpness,
    frames: withoutRepeats(closed({ frames, hasNext, early, late })),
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

interface RunFrames {
  readonly frames: readonly TrackFrame[];
  readonly hasNext: boolean;
  readonly early: TrackFrame | undefined;
  readonly late: TrackFrame | undefined;
}

function closed({ frames, hasNext, early, late }: RunFrames): readonly TrackFrame[] {
  const [first, last] = [frames[0], frames.at(-1)];
  if (first === undefined || last === undefined) return frames;
  const before = first.at > 0 ? [{ ...(early ?? first), at: first.at - blink, opacity: 0 }] : [];
  const after =
    hasNext || last.opacity > 0 ? [{ ...(late ?? last), at: last.at + blink, opacity: 0 }] : [];
  return [...before, ...frames, ...after];
}

function onTheWay(from: Seen, to: Seen): TrackFrame {
  const apart = to.sample.at - from.sample.at;
  const share = blink / Math.abs(apart);
  const part = (start: number, end: number) => start + (end - start) * share;
  return {
    at: from.sample.at + Math.sign(apart) * blink,
    x: part(from.pose.x, to.pose.x),
    y: part(from.pose.y, to.pose.y),
    turn: part(from.pose.turn, to.pose.turn),
    scale: part(from.pose.scale, to.pose.scale),
    opacity: from.pose.opacity,
  };
}

function sharpnessOf(run: readonly Seen[], crop: Part, view: ViewSize): number {
  const scales = run.map(({ largest }) => largest);
  const atRest = run
    .filter(({ sample: { at }, part }) => Number.isInteger(at) && part !== undefined)
    .map(({ largest }) => largest);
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
