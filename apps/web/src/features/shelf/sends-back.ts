import type { CatActor } from "../acts/cat/cat-actor.ts";
import { HeldThing } from "../acts/held-thing.ts";
import { refuses, sendsBack } from "../acts/table-acts.ts";
import { place, type ActOnShelf } from "./shelf-stage.ts";

/** Something is offered. The cat shakes its head and sends it back, as on the Learner's own table. */
export class SendsBack implements ActOnShelf {
  constructor(cat: CatActor) {
    this.#thing = new HeldThing(cat);
  }

  readonly stillCues = [refuses];

  cues() {
    return sendsBack(this.#thing);
  }

  begin(): void {}

  end(): void {
    this.#thing.put("offered");
  }

  advance(): void {
    this.#thing.advance();
  }

  get isStill(): boolean {
    return this.#thing.isStill;
  }

  drawInto(drawing: SVGSVGElement): void {
    place(drawing, "thing", this.#thing.asText());
  }

  readonly #thing: HeldThing;
}
