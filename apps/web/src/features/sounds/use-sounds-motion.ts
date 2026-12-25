import type { SoundIntro, Voice } from "@streetthai/content";
import { toneStrokePath, type Tone } from "@streetthai/ui";
import { useLayoutEffect, useRef, type RefObject } from "react";
import type { FrameOrder } from "../../ride/frame-order.ts";
import type { SwipeHand } from "../steps/use-swipe.ts";
import { createLineTrace, type LineTrace, type TraceLook } from "./line-trace.ts";
import { createScreenGlide, type ScreenGlide } from "./screen-glide.ts";
import type { SoundsRun } from "./sounds-run.ts";

export interface SoundsMotionOptions {
  /** Holds everything with `data-screen`, which moves, and `data-heading`, which only fades. */
  root: RefObject<HTMLElement | null>;
  intro: SoundIntro;
  voice: Voice;
  run: SoundsRun;
  frames: FrameOrder;
  onStill: () => void;
}

/**
 * Moves the screens of the intro, and the line of the first screen that bends from one tone into another.
 * React says which screen is open. The way there is written to the elements frame by frame. Returns what a
 * finger moves.
 */
export function useSoundsMotion({
  root,
  intro,
  voice,
  run,
  frames,
  onStill,
}: SoundsMotionOptions): RefObject<SwipeHand | null> {
  const hand = useRef<SwipeHand>(null);
  const mover = useRef<Mover | undefined>(undefined);
  const [first, second] = intro[0] ?? [];
  const from = first?.lines[voice].syllables[0]?.tone ?? "mid";
  const to = second?.lines[voice].syllables[0]?.tone ?? "mid";
  const { screen, saying, change } = run;
  const part = screen === 0 && saying?.kind === "list" ? `${saying.word} ${saying.part}` : "none";

  useLayoutEffect(() => {
    const created = createMover(frames, {
      screens: createScreenGlide(intro.length, screen),
      trace: createLineTrace(from, to),
      tones: { from, to },
    });
    mover.current = created;
    return () => created.end();
  }, [frames, from, intro, to]);

  useLayoutEffect(() => {
    mover.current?.go((moving) =>
      moving.screens.go(screen, frames.first.reduced() ? "at-once" : change.way),
    );
  }, [change]);

  useLayoutEffect(() => {
    if (frames.first.reduced()) return;
    mover.current?.go(({ trace }) => {
      if (part === "0 sounds") trace.fade();
      else if (part === "1 pause") trace.bend();
      else if (part === "none") trace.settle();
    });
  }, [frames, part]);

  useLayoutEffect(() => {
    mover.current?.show({ root: root.current, onStill });
    hand.current = {
      drag: (by, time) => mover.current?.go(({ screens }) => screens.drag(by, time)),
      letGo: (isAtRest) => mover.current?.go(({ screens }) => screens.letGo(isAtRest)),
    };
  });

  return hand;
}

interface Moving {
  readonly screens: ScreenGlide;
  readonly trace: LineTrace;
  readonly tones: BentTones;
}

interface BentTones {
  readonly from: Tone;
  readonly to: Tone;
}

interface Shown {
  readonly root: HTMLElement | null;
  readonly onStill: () => void;
}

interface Mover {
  go(change: (moving: Moving) => void): void;
  show(shown: Shown): void;
  end(): void;
}

function createMover(frames: FrameOrder, moving: Moving): Mover {
  const { screens, trace } = moving;
  let shown: Shown | undefined;
  let last: number | undefined;
  let cancel: (() => void) | undefined;

  function draw(time: number): void {
    cancel = undefined;
    const passed = time - (last ?? time);
    last = time;
    screens.advance(passed);
    trace.advance(passed);
    write();
    if (screens.isStill) shown?.onStill();
    request();
  }

  function request(): void {
    if (screens.isStill && trace.isStill) last = undefined;
    else cancel ??= frames.first.nextFrame(draw);
  }

  function write(): void {
    if (shown?.root === null || shown === undefined) return;
    writeScreens(shown.root, screens);
    writeTrace(shown.root, trace.look(), moving.tones);
  }

  return {
    go(change) {
      change(moving);
      write();
      request();
    },
    show(next) {
      shown = next;
      write();
      if (screens.isStill) next.onStill();
    },
    end() {
      cancel?.();
    },
  };
}

/** The open title fades in without being hidden, because a hidden one could not take the focus. */
function writeScreens(root: HTMLElement, screens: ScreenGlide): void {
  for (const panel of root.querySelectorAll<HTMLElement>("[data-screen]")) {
    const { x, strength } = screens.look(Number(panel.dataset["screen"]));
    panel.style.transform = x === 0 ? "" : `translateX(${x}px)`;
    appear(panel, strength);
  }
  for (const heading of root.querySelectorAll<HTMLElement>("[data-heading]")) {
    appear(heading, screens.look(Number(heading.dataset["heading"])).strength);
    if (heading.ariaHidden !== "true") heading.style.visibility = "";
  }
}

function appear(element: HTMLElement, strength: number): void {
  element.style.opacity = strength === 1 ? "" : `${strength}`;
  element.style.visibility = strength === 0 ? "hidden" : "";
}

/** Writes the second word of the first screen, with the line of the first word on its way to it. */
function writeTrace(root: HTMLElement, { letters, line, bend }: TraceLook, tones: BentTones): void {
  const [first, second] = root.querySelectorAll<HTMLElement>('[data-screen="0"] [data-word]');
  const text = second?.querySelector<HTMLElement>('[data-slot="tone-syllable-text"]');
  const stroke = second?.querySelector<SVGSVGElement>('[data-slot="tone-stroke"]');
  const source = first?.querySelector<SVGSVGElement>('[data-slot="tone-stroke"]');
  const path = stroke?.querySelector("path");
  if (!text || !stroke || !source || !path) return;
  text.style.opacity = letters === 1 ? "" : `${letters}`;
  const ghost = second?.querySelector<SVGSVGElement>('[data-slot="tone-ghost"]');
  if (bend === undefined) {
    ghost?.remove();
    stroke.style.opacity = line === 1 ? "" : `${line}`;
    for (const name of ["transform", "transformOrigin", "color", "zIndex"] as const) {
      stroke.style[name] = "";
    }
    const drawn = toneStrokePath(tones.to);
    if (path.getAttribute("d") !== drawn) path.setAttribute("d", drawn);
    return;
  }
  const trace = ghost ?? ghostOf(stroke);
  trace.style.opacity = `${line}`;
  const [here, there] = [source.getBoundingClientRect(), trace.getBoundingClientRect()];
  const left = 1 - bend.share;
  const wide = 1 + (here.width / there.width - 1) * left;
  const high = 1 + (here.height / there.height - 1) * left;
  stroke.style.opacity = "";
  stroke.style.zIndex = "20";
  stroke.style.transformOrigin = "0 0";
  stroke.style.transform = `translate(${(here.left - there.left) * left}px, ${(here.top - there.top) * left}px) scale(${wide}, ${high})`;
  stroke.style.color = `color-mix(in oklab, var(--tone-${tones.from}) ${left * 100}%, var(--tone-${tones.to}))`;
  path.setAttribute("d", bend.path);
}

/** A copy of the word's own line, which fades out while the other one arrives. */
function ghostOf(stroke: SVGSVGElement): SVGSVGElement {
  const ghost = stroke.cloneNode(true);
  if (!(ghost instanceof SVGSVGElement)) return stroke;
  ghost.dataset["slot"] = "tone-ghost";
  ghost.querySelector('[data-slot="tone-fill"]')?.remove();
  stroke.after(ghost);
  return ghost;
}
