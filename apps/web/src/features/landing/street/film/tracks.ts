import { clamp, mix } from "./numbers.ts";

export interface Track {
  readonly element: HTMLElement;
  readonly frames: readonly TrackFrame[];
}

export interface TrackFrame extends Pose {
  readonly at: number;
}

export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  readonly scale: number;
  readonly opacity: number;
}

export interface TracksOptions {
  readonly tracks: readonly Track[];
  readonly scenes: number;
  readonly gap: number;
  readonly signal: AbortSignal;
  readonly isByBrowser: boolean;
}

export function playWithScroll({ tracks, scenes, gap, signal, isByBrowser }: TracksOptions): void {
  if (isByBrowser) playByBrowser(tracks, scenes, gap, signal);
  else playByScript(tracks, scenes, gap, signal);
}

export interface Browser {
  supports(condition: string): boolean;
  readonly isWebKit: boolean;
}

/** Whether the browser may move the layers with the scroll on its own. */
export function movesLayersWell({ supports, isWebKit }: Browser): boolean {
  // PLATFORM: WebKit in Playwright 1.5 and in Safari 27 often keeps the old picture of such a layer,
  // so scenes stand there without their ground or with the words of the scene before.
  return !isWebKit && supports("animation-timeline: scroll()");
}

export function put({ element, frames }: Track, at: number): void {
  const pose = poseAt(frames, at);
  element.style.opacity = `${pose.opacity}`;
  element.style.transform = transformOf(pose);
}

export function poseAt(frames: readonly TrackFrame[], at: number): Pose {
  const next = frames.findIndex((frame) => frame.at >= at);
  const to = frames[next === -1 ? frames.length - 1 : next] ?? hidden;
  const from = next > 0 ? (frames[next - 1] ?? to) : to;
  const share = to.at === from.at ? 1 : clamp((at - from.at) / (to.at - from.at));
  return {
    x: mix(from.x, to.x, share),
    y: mix(from.y, to.y, share),
    turn: mix(from.turn, to.turn, share),
    scale: mix(from.scale, to.scale, share),
    opacity: mix(from.opacity, to.opacity, share),
  };
}

export function withoutRepeats(frames: readonly TrackFrame[]): readonly TrackFrame[] {
  return frames.filter((frame, index) => {
    const [before, after] = [frames[index - 1], frames[index + 1]];
    if (before === undefined || after === undefined) return true;
    return !isSamePose(before, frame) || !isSamePose(frame, after);
  });
}

function playByBrowser(
  tracks: readonly Track[],
  scenes: number,
  gap: number,
  signal: AbortSignal,
): void {
  const last = scenes - 1;
  for (const track of tracks) put(track, window.scrollY / gap);
  const rules = tracks.map(({ element, frames: own }, index) => {
    const frames = fromStartToEnd(own, last);
    const name = `street-track-${index}`;
    element.dataset["track"] = `${index}`;
    const steps = frames.map(
      (frame) => `${((frame.at / last) * 100).toFixed(4)}%{${styleOf(frame)}}`,
    );
    return `@keyframes ${name}{${steps.join("")}}[data-track="${index}"]{animation:${name} 1ms linear both;animation-duration:auto;animation-timeline:scroll(root block);animation-range:0px ${last * gap}px}`;
  });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(rules.join("\n"));
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  signal.addEventListener("abort", () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((other) => other !== sheet);
    for (const { element } of tracks) delete element.dataset["track"];
    takeBack(tracks);
  });
}

function fromStartToEnd(frames: readonly TrackFrame[], last: number): readonly TrackFrame[] {
  const [first, end] = [frames[0], frames.at(-1)];
  if (first === undefined || end === undefined) return frames;
  return [
    ...(first.at > 0 ? [{ ...first, at: 0 }] : []),
    ...frames,
    ...(end.at < last ? [{ ...end, at: last }] : []),
  ];
}

function playByScript(
  tracks: readonly Track[],
  scenes: number,
  gap: number,
  signal: AbortSignal,
): void {
  let frame = 0;
  let shown = Number.NaN;
  const show = () => {
    frame = 0;
    const [before, at] = [shown, clamp(window.scrollY / gap, 0, scenes - 1)];
    shown = at;
    for (const track of tracks) if (!isStillOutside(track, before, at)) put(track, at);
  };
  const ask = () => {
    if (frame === 0) frame = requestAnimationFrame(show);
  };
  window.addEventListener("scroll", ask, { passive: true, signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    takeBack(tracks);
  });
  show();
}

function isStillOutside({ frames }: Track, before: number, now: number): boolean {
  const [start, end] = [frames[0]?.at ?? 0, frames.at(-1)?.at ?? 0];
  return (before < start && now < start) || (before > end && now > end);
}

function takeBack(tracks: readonly Track[]): void {
  for (const { element } of tracks) {
    element.style.opacity = "";
    element.style.transform = "";
  }
}

const hidden: TrackFrame = { at: 0, x: 0, y: 0, turn: 0, scale: 1, opacity: 0 };

function styleOf(frame: TrackFrame): string {
  return `opacity:${+frame.opacity.toFixed(3)};transform:${transformOf(frame)}`;
}

function transformOf({ x, y, turn, scale }: Pose): string {
  return `translate(${+x.toFixed(2)}px,${+y.toFixed(2)}px) rotate(${+turn.toFixed(3)}deg) scale(${+scale.toFixed(5)})`;
}

function isSamePose(one: Pose, other: Pose): boolean {
  return (
    Math.abs(one.x - other.x) < 0.01 &&
    Math.abs(one.y - other.y) < 0.01 &&
    Math.abs(one.turn - other.turn) < 0.001 &&
    Math.abs(one.scale - other.scale) < 0.00001 &&
    Math.abs(one.opacity - other.opacity) < 0.001
  );
}
