import { pileSizes, type TablePose } from "./acts.ts";
import { CatActor } from "./cat/cat-actor.ts";
import { standing } from "./cat/cat-pose.ts";
import { step, type Cue } from "./cat/springs.ts";
import { FallingPile } from "./falling-pile.ts";
import { HeldThing } from "./held-thing.ts";
import { onPile } from "./pile-places.ts";
import type { Stage } from "./stage.ts";
import {
  behindTable,
  comesUp,
  comingUp,
  hugs,
  looksUp,
  nods,
  refuses,
  sendsBack,
  standsUp,
} from "./table-acts.ts";

/**
 * The cat, its mango and the pile on the Learner's table, on their way to a `TablePose`. What an act has begun comes
 * true also when the next one breaks into it: the cat has its mango in its arms, or the mango lies where it was sent.
 */
export class TableStage implements Stage<TablePose> {
  constructor() {
    this.#cat.set(behindTable);
  }

  show(next: TablePose): void {
    const last = this.#shown;
    if (next === last) return;
    if (last === undefined) {
      this.#stand(next);
      return;
    }
    this.#shown = next;
    if (next.piles !== last.piles) this.#pile.clear();
    this.#pile.grow(next.pile);
    const isPutDown = last.likes > 0 && next.likes === 0 && next.moving !== "not";
    if (isPutDown) this.#thing.slideTo(next.refusals > 0 ? "sentBack" : "offered", 0.3);
    if (isPutDown || (next.isThere && !last.isThere && next.moving === undefined)) {
      this.#cat.play([standsUp]);
    }
    if (next.moving === undefined) this.#finish(next);
    else if (hasActed(last, next)) this.#begin(next, last);
  }

  showStill(next: TablePose): void {
    this.#stand({ ...next, isThere: true });
    this.#shown = next;
    const { likes, pile, refusals } = next;
    if (likes === 0 && refusals > 0) {
      this.#thing.put("offered");
      this.#cat.standAfter([refuses]);
    }
    if (pile > 0) this.#cat.standAfter(looksUp(pile, largestPile, likes > 0));
  }

  advance(ms: number): void {
    this.#left += ms / 1000;
    for (; this.#left >= step; this.#left -= step) this.#advanceStep();
  }

  get isStill(): boolean {
    return this.#cat.isStill && this.#thing.isStill && this.#pile.isStill;
  }

  drawInto(drawing: SVGSVGElement): void {
    this.#cat.drawInto(drawing);
    const find = (name: string) => drawing.querySelector(`[data-stands="${name}"]`);
    find("mango")?.setAttribute("transform", this.#thing.asText());
    drawing.dataset["behind"] = String(this.#isBehind);
    drawing.querySelectorAll('[data-slot="fallen-mango"]').forEach((thing, place) => {
      const fall = this.#pile.at(place);
      thing.setAttribute("opacity", String(fall.seen));
      thing.setAttribute("transform", onPile(place, fall));
    });
  }

  /** As if everything had been there before somebody looked. */
  #stand(next: TablePose): void {
    this.#shown = next;
    const { isThere, likes, refusals, pile } = next;
    this.#isBehind = !isThere;
    if (!isThere) return;
    this.#cat.set(standing);
    this.#cat.standAfter([standsUp]);
    this.#thing.put("offered");
    if (likes > 0) this.#cat.standAfter(hugs(this.#thing));
    this.#thing.put(likes > 0 ? "held" : refusals > 0 ? "sentBack" : "offered");
    this.#pile.put(pile);
  }

  #begin(next: TablePose, last: TablePose): void {
    const { moving, likes, refusals } = next;
    if (likes > 0 && moving !== "like" && !this.#thing.isHeld) this.#thing.hold(0.28);
    if (likes === 0 && refusals > 0 && moving !== "not") this.#thing.slideTo("sentBack", 0.4);
    this.#cat.play([...(last.isThere ? [] : comesUpBefore(moving)), ...this.#actOf(next, last)]);
  }

  #actOf({ moving, likes, pile }: TablePose, { isThere }: TablePose): readonly Cue[] {
    switch (moving) {
      case "like": {
        const act = hugs(this.#thing);
        if (this.#thing.isGripped) this.#thing.hold();
        return this.#withLife(act);
      }
      case "a-lot":
        return this.#withLife(looksUp(pile, largestPile, likes > 0));
      case "nod":
        return this.#withLife(nods(likes > 0));
      case "not":
        return this.#withLife(
          sendsBack(this.#thing).map((cue) => later(cue, isThere ? 0 : comingUp)),
        );
      case "arrive":
        return this.#withLife([]);
      case undefined:
        return [];
    }
  }

  /** A moment after the first act an ear twitches. It happens once for each table. */
  #withLife(act: readonly Cue[]): readonly Cue[] {
    if (this.#hasShownLife) return act;
    const end = Math.max(comingUp, ...act.map(({ at }) => at));
    const does = () => {
      this.#hasShownLife = true;
      this.#cat.twitch();
    };
    return [...act, { at: end + 1400, does, isExtra: true }];
  }

  #finish({ likes, refusals }: TablePose): void {
    this.#cat.finish();
    if (likes > 0) this.#thing.hold(0.1);
    else if (refusals > 0) this.#thing.slideTo("sentBack", 0.12);
    this.#pile.hurry();
  }

  #advanceStep(): void {
    this.#cat.advance();
    this.#thing.advance();
    const landed = this.#pile.advance();
    if (landed > 0) this.#cat.push({ hipY: 24 * landed, headY: 34 * landed });
    if (this.#shown?.isThere === true && this.#cat.at("rootY") < 0.5) this.#isBehind = false;
  }

  readonly #cat = new CatActor();
  readonly #thing = new HeldThing(this.#cat);
  readonly #pile = new FallingPile();
  #shown: TablePose | undefined;
  #isBehind = true;
  #hasShownLife = false;
  #left = 0;
}

const largestPile = pileSizes[2];

function hasActed(last: TablePose, next: TablePose): boolean {
  return (["isThere", "likes", "nods", "refusals", "pile", "piles"] as const).some(
    (one) => last[one] !== next[one],
  );
}

/** Before it says "not" the cat comes up. Every other act finds it there, because the Learner's own voice waits for nobody. */
function comesUpBefore(moving: TablePose["moving"]): readonly Cue[] {
  return moving === "not" || moving === "arrive" ? comesUp() : [];
}

function later(cue: Cue, ms: number): Cue {
  return { ...cue, at: cue.at + ms };
}
