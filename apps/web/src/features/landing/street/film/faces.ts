import { find, findAll } from "./film-error.ts";
import { see, setAttributeIfChanged, setTransform, turn } from "./placing.ts";
import type { Springs } from "./springs.ts";

export type Face = "cat" | "dog" | "bee";

export interface Faces {
  speak(face: Face, share: number): void;
  close(face: Face): void;
  greet(greeting: Greeting): void;
  lookBack(when: "day" | "night", isBack: boolean): void;
  blink(face: Face): void;
  draw(): void;
  lookingFrom(face: Face | "house"): Element;
}

export interface Greeting {
  readonly wave: number;
  readonly nod: number;
}

export function createFaces(world: Element, springs: Springs): Faces {
  const byNight = (name: string) => find(world, `#street-night-${name}`);
  const byDay = (name: string) => find(world, `#street-${name}`);
  const both = (name: string) => [byDay(name), byNight(name)] as const;
  const mouth = find(byDay("cat"), '[data-part="mouth"]');
  const beeMouths = both("bee-mouth");
  const [forearms, beeHeads] = [both("bee-forearm"), both("bee-head")];
  const beeEars = beeHeads.map(
    (head) => [find(head, ".ear-left"), find(head, ".ear-right")] as const,
  );
  const catEars = [find(byDay("cat"), ".ear-left"), find(byDay("cat"), ".ear-right")] as const;
  const jaw = byDay("dog-jaw");
  const backJaws = both("dog-jaw-back");
  const looks = findAll(world, ".look").map((look) => ({
    look,
    reach: Number(look.dataset["m"] ?? 1.7),
  }));
  const heads = {
    day: { side: byDay("dog-head"), back: byDay("dog-head-back") },
    night: { side: byNight("dog-head"), back: byNight("dog-head-back") },
  };
  const whole = { cat: both("cat"), dog: both("dog"), bee: both("bee") };

  const open = {
    cat: (share: number) =>
      setAttributeIfChanged(
        mouth,
        "d",
        share > 0.04 ? `M-3.8 8.3Q0 ${(9 + share * 9).toFixed(1)} 3.8 8.3Z` : "",
      ),
    dog: (share: number) => {
      turn(jaw, share * 13, "74 -60");
      for (const back of backJaws)
        setTransform(
          back,
          `translate(68 -57) scale(1 ${(0.45 + share * 0.65).toFixed(3)}) translate(-68 57)`,
        );
    },
    bee: (share: number) => stretch(0.3 + share * 0.95),
  } as const satisfies Readonly<Record<Face, (share: number) => void>>;

  function stretch(share: number): void {
    for (const each of beeMouths)
      setTransform(each, `translate(0 23) scale(1 ${share.toFixed(3)}) translate(0 -23)`);
  }

  return {
    speak: (face, share) => open[face](share),
    close: (face) => (face === "bee" ? stretch(1) : open[face](0)),
    greet({ wave, nod }) {
      for (const arm of forearms) turn(arm, wave, "-78 72");
      for (const head of beeHeads) setTransform(head, `translate(0 ${nod.toFixed(2)})`);
    },
    lookBack(when, isBack) {
      const { side, back } = heads[when];
      setAttributeIfChanged(back, "display", isBack ? "inline" : "none");
      for (const part of side.children)
        if (part !== back && part instanceof SVGElement) see(part, !isBack);
    },
    blink(face) {
      for (const lid of whole[face].flatMap((one) => findAll(one, ".lid")))
        lid.animate(blinking, { duration: 210 });
    },
    draw() {
      const { lookAcross, lookDown, catLeftEar, catRightEar, beeLeftEar, beeRightEar } = springs;
      for (const { look, reach } of looks) {
        const [x, y] = [lookAcross.at * reach, lookDown.at * reach];
        setTransform(look, `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      }
      turn(catEars[0], catLeftEar.at, "-22 -8");
      turn(catEars[1], catRightEar.at, "-22 -8");
      for (const [left, right] of beeEars) {
        turn(left, beeLeftEar.at, "-18 -28");
        turn(right, -beeRightEar.at, "18 -28");
      }
    },
    lookingFrom: (face) =>
      ({
        cat: byDay("cat-head"),
        dog: byDay("dog-head"),
        bee: byNight("bee-head"),
        house: byNight("house"),
      })[face],
  };
}

const blinking = [
  { transform: "scaleY(0)" },
  { transform: "scaleY(2)", offset: 0.45 },
  { transform: "scaleY(2)", offset: 0.6 },
  { transform: "scaleY(0)" },
];
