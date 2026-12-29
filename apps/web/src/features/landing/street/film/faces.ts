import { copiesOf, findAll } from "./film-error.ts";
import { see, setAttributeIfChanged, setTransform, turn } from "./placing.ts";
import type { Springs } from "./springs.ts";

export type Face = "cat" | "dog" | "bee";

export interface Faces {
  speak(face: Face, share: number): void;
  close(face: Face): void;
  greet(greeting: Greeting): void;
  lookBack(when: "day" | "night", isBack: boolean): void;
  blink(face: Face): void;
  wave(): void;
  draw(): void;
  lookingFrom(face: Face | "house"): Element | undefined;
}

export interface Greeting {
  readonly wave: number;
  readonly nod: number;
}

export function createFaces(world: Element, springs: Springs): Faces {
  const both = (name: string) => [...copiesOf(world, name), ...copiesOf(world, `night-${name}`)];
  const mouths = inside(copiesOf(world, "cat"), '[data-part="mouth"]');
  const [beeMouths, forearms, beeHeads] = [
    both("bee-mouth"),
    both("bee-forearm"),
    both("bee-head"),
  ];
  const beeEars = { left: inside(beeHeads, ".ear-left"), right: inside(beeHeads, ".ear-right") };
  const cats = copiesOf(world, "cat");
  const catEars = { left: inside(cats, ".ear-left"), right: inside(cats, ".ear-right") };
  const [jaws, backJaws] = [copiesOf(world, "dog-jaw"), both("dog-jaw-back")];
  const looks = findAll(world, ".look").map((look) => ({
    look,
    reach: Number(look.dataset["m"] ?? 1.7),
  }));
  const waves = copiesOf(world, "cat-wave");

  const open = {
    cat: (share: number) => {
      const path = share > 0.04 ? `M-3.8 8.3Q0 ${(9 + share * 9).toFixed(1)} 3.8 8.3Z` : "";
      for (const mouth of mouths) setAttributeIfChanged(mouth, "d", path);
    },
    dog: (share: number) => {
      for (const jaw of jaws) turn(jaw, share * 13, "74 -60");
      const stretched = `translate(68 -57) scale(1 ${(0.45 + share * 0.65).toFixed(3)}) translate(-68 57)`;
      for (const jaw of backJaws) setTransform(jaw, stretched);
    },
    bee: (share: number) => stretch(0.3 + share * 0.95),
  } as const satisfies Readonly<Record<Face, (share: number) => void>>;

  function stretch(share: number): void {
    for (const mouth of beeMouths)
      setTransform(mouth, `translate(0 23) scale(1 ${share.toFixed(3)}) translate(0 -23)`);
  }

  return {
    speak: (face, share) => open[face](share),
    close: (face) => (face === "bee" ? stretch(1) : open[face](0)),
    greet({ wave, nod }) {
      for (const arm of forearms) turn(arm, wave, "-78 72");
      for (const head of beeHeads) setTransform(head, `translate(0 ${nod.toFixed(2)})`);
    },
    lookBack(when, isBack) {
      const name = when === "day" ? "dog-head" : "night-dog-head";
      for (const back of copiesOf(world, `${name}-back`))
        setAttributeIfChanged(back, "display", isBack ? "inline" : "none");
      for (const side of copiesOf(world, name))
        for (const part of side.children)
          if (part instanceof SVGElement && part.dataset["id"] !== `street-${name}-back`)
            see(part, !isBack);
    },
    blink(face) {
      for (const lid of inside(both(face), ".lid")) lid.animate(blinking, { duration: 210 });
    },
    wave() {
      for (const arm of waves) arm.animate(waving, { duration: 1100, easing: "ease-in-out" });
    },
    draw() {
      const { lookAcross, lookDown, catLeftEar, catRightEar, beeLeftEar, beeRightEar } = springs;
      for (const { look, reach } of looks) {
        const [x, y] = [lookAcross.at * reach, lookDown.at * reach];
        setTransform(look, `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      }
      for (const ear of catEars.left) turn(ear, catLeftEar.at, "-22 -8");
      for (const ear of catEars.right) turn(ear, catRightEar.at, "-22 -8");
      for (const ear of beeEars.left) turn(ear, beeLeftEar.at, "-18 -28");
      for (const ear of beeEars.right) turn(ear, -beeRightEar.at, "18 -28");
    },
    lookingFrom(face) {
      const names = {
        cat: "cat-head",
        dog: "dog-head",
        bee: "night-bee-head",
        house: "night-house",
      };
      return copiesOf(world, names[face]).find((part) => part.getBoundingClientRect().width > 0);
    },
  };
}

const blinking = [
  { transform: "scaleY(0)" },
  { transform: "scaleY(2)", offset: 0.45 },
  { transform: "scaleY(2)", offset: 0.6 },
  { transform: "scaleY(0)" },
];

const waving = [0, 13, -13, 13, -13, 9, 0].map((degrees) => ({
  transformOrigin: "-13px 25px",
  transform: `rotate(${degrees}deg)`,
}));

function inside(parts: readonly SVGElement[], selector: string): readonly SVGElement[] {
  return parts.flatMap((part) => findAll(part, selector));
}
