import { CatActor } from "../acts/cat/cat-actor.ts";
import { standing } from "../acts/cat/cat-pose.ts";
import { step, type Cue } from "../acts/cat/springs.ts";
import type { Stage } from "../acts/stage.ts";
import type { ShelfPose } from "./shelf-drawing.tsx";

/** One small word: what the cat does, and the things around it, which only move because something moves them. */
export interface ActOnShelf {
  cues(): readonly Cue[];
  /** What the cat does in the one still picture, where that isn't the end of the act. */
  readonly stillCues?: readonly Cue[];
  /** The act begins now. */
  begin(): void;
  /** Everything stands at once as in the one still picture. */
  end(): void;
  /** One step of time, of the length `step`. */
  advance(): void;
  readonly isStill: boolean;
  drawInto(drawing: SVGSVGElement): void;
}

/** The cat of the shelf and the things of one act. It stands until the voice is over, and then it acts once. */
export class ShelfStage implements Stage<ShelfPose> {
  constructor(create: (cat: CatActor) => ActOnShelf) {
    this.#cat.set(standing);
    this.#act = create(this.#cat);
  }

  show(next: ShelfPose): void {
    if (next === this.#shown) return;
    this.#shown = next;
    if (next === "still") this.#end();
    if (next !== "acts") return;
    this.#act.begin();
    this.#cat.play(this.#act.cues());
  }

  showStill(next: ShelfPose): void {
    this.#shown = next;
    this.#end();
  }

  advance(ms: number): void {
    this.#left += ms / 1000;
    while (this.#left >= step) {
      this.#left -= step;
      this.#cat.advance();
      this.#act.advance();
    }
  }

  get isStill(): boolean {
    return this.#cat.isStill && this.#act.isStill;
  }

  drawInto(drawing: SVGSVGElement): void {
    this.#cat.drawInto(drawing);
    this.#act.drawInto(drawing);
  }

  #end(): void {
    this.#cat.standAfter(this.#act.stillCues ?? this.#act.cues());
    this.#act.end();
  }

  readonly #cat = new CatActor();
  readonly #act: ActOnShelf;
  #shown: ShelfPose | undefined;
  #left = 0;
}

/** Writes where a thing of the picture is now. */
export function place(drawing: Element, name: string, transform: string): void {
  drawing.querySelector(`[data-stands="${name}"]`)?.setAttribute("transform", transform);
}

/** Shows a thing of the picture, or hides it. */
export function see(drawing: Element, name: string, isSeen: boolean): void {
  drawing.querySelector(`[data-stands="${name}"]`)?.setAttribute("opacity", isSeen ? "1" : "0");
}
