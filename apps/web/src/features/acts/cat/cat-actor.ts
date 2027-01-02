import { CatBody, type PartsNow } from "./cat-body.ts";
import { channels, standing, type Pose } from "./cat-pose.ts";
import { asText } from "./matrix.ts";
import { Springs, step, type Cue, type Look } from "./springs.ts";

export interface CatActorOptions {
  /** Both elbows go up with a raised arm, as in a shrug. Without it only the right one does. */
  readonly bendsBoth?: boolean;
}

/**
 * The cat, which acts what it is told. A new act takes over its body where it is, with the speed that it has, so it may
 * begin at any moment. Draw it with `CatBehind`, `CatHead` and `CatArms` in one SVG element.
 */
export class CatActor {
  constructor({ bendsBoth = false }: CatActorOptions = {}) {
    this.#body = new CatBody(this.#springs, bendsBoth ? ["left", "right"] : ["right"]);
  }

  /** Begins an act. What is left of the last one is dropped. */
  play(cues: readonly Cue[]): void {
    this.#time = 0;
    this.#cues = cues.toSorted((one, other) => one.at - other.at);
  }

  /** Goes to the end of the act within a blink, from wherever it is. */
  finish(): void {
    this.#takeRest();
    this.#springs.hurry();
  }

  /** Stands at once as it does at the end of this act, and nothing has moved. */
  standAfter(cues: readonly Cue[]): void {
    this.play(cues);
    this.#takeRest();
    this.#settle();
  }

  set(pose: Partial<Pose>): void {
    this.#springs.set(pose);
  }

  twitch(): void {
    this.#body.twitch();
  }

  push(kick: Partial<Pose>): void {
    this.#springs.kick(kick);
  }

  at(name: keyof Pose): number {
    return this.#springs.at(name);
  }

  speed(name: keyof Pose): number {
    return this.#springs.speed(name);
  }

  /** One step of time, of the length `step`. */
  advance(): void {
    this.#time += step * 1000;
    while (this.#cues[0] !== undefined && this.#cues[0].at <= this.#time) this.#take(this.#cues[0]);
    this.#springs.advance();
    this.#body.advance();
    if (this.isStill) this.#settle();
  }

  /** Nothing of it moves any more, and nothing is still to come. */
  get isStill(): boolean {
    return this.#cues.length === 0 && this.#springs.isStill && this.#body.isStill;
  }

  parts(): PartsNow {
    const body = this.#body.parts();
    const { eyes, mouth } = this.#look;
    const shows = new Map([
      ...body.shows,
      ["awake", eyes === "open" ? 1 : 0],
      ["asleep", eyes === "shut" ? 1 : 0],
      ["smile", mouth === "smiles" ? 1 : 0],
      ["oh", mouth === "says-oh" ? 1 : 0],
    ]);
    return { ...body, shows };
  }

  /** Writes where each part is now into the drawing. */
  drawInto(drawing: Element): void {
    if (this.#drawing !== drawing) this.#find(drawing);
    const { moves, shows } = this.parts();
    for (const [name, matrix] of moves)
      this.#found.get(name)?.setAttribute("transform", asText(matrix));
    for (const [name, much] of shows)
      this.#found.get(name)?.setAttribute("opacity", much.toFixed(2));
  }

  #find(drawing: Element): void {
    this.#drawing = drawing;
    this.#found = new Map(
      [...drawing.querySelectorAll("[data-part]")].map((part) => [
        part.getAttribute("data-part") ?? "",
        part,
      ]),
    );
  }

  #take(cue: Cue): void {
    this.#cues = this.#cues.slice(1);
    this.#springs.aim(cue);
    if (cue.kick !== undefined) this.#springs.kick(cue.kick);
    this.#look = { ...this.#look, ...cue.look };
    cue.does?.();
  }

  #takeRest(): void {
    const rest = this.#cues.filter(({ isExtra }) => isExtra !== true);
    for (const { at, to, look, does } of rest) {
      this.#take({ at, ...(to && { to }), ...(look && { look }), ...(does && { does }) });
    }
    this.#cues = [];
  }

  #settle(): void {
    this.#springs.rest();
    this.#body.rest();
  }

  readonly #springs = new Springs(channels, standing);
  readonly #body: CatBody;
  #drawing: Element | undefined;
  #found: ReadonlyMap<string, Element> = new Map();
  #cues: readonly Cue[] = [];
  #time = 0;
  #look: Look = { eyes: "open", mouth: "smiles" };
}
