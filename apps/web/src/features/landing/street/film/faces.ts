import { copiesOf, findAll } from "./film-error.ts";
import { see, setAttributeIfChanged, setTransform, turn } from "./placing.ts";
import type { Springs } from "./springs.ts";

export type Face = "cat" | "dog" | "bee";

export interface Faces {
  speak(face: Face, share: number): void;
  close(face: Face): void;
  greet(greeting: Greeting): void;
  lookBack(isBack: boolean): void;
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
  const heads = { cat: both("cat-head"), dog: both("dog-head"), bee: both("bee-head") } as const;
  const mouths = inside(heads.cat, '[data-part="mouth"]');
  const [beeMouths, forearms] = [both("bee-mouth"), both("bee-forearm")];
  const dogEars = { side: both("dog-ear"), near: both("dog-ear-near"), far: both("dog-ear-far") };
  const beeEars = { left: inside(heads.bee, ".ear-left"), right: inside(heads.bee, ".ear-right") };
  const cats = copiesOf(world, "cat");
  const catEars = { left: inside(cats, ".ear-left"), right: inside(cats, ".ear-right") };
  const [jaws, backJaws] = [both("dog-jaw"), both("dog-jaw-back")];
  const looks = findAll(world, ".look").map((look) => ({
    look,
    reach: Number(look.dataset["m"] ?? 1.7),
  }));
  const [dayArms, nightArms] = [copiesOf(world, "cat-wave"), copiesOf(world, "night-cat-arm")];
  let beeNod = 0;

  const open = {
    cat: (share: number) => {
      const path = share > 0.04 ? `M-4 8.2Q0 ${(9 + share * 11).toFixed(1)} 4 8.2Z` : "";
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

  function move(face: Face, share: number): void {
    if (face === "cat") springs.catArm.to = -share * 24;
    if (face === "dog") springs.dogEar.to = share * 9;
    springs[headSprings[face]].to = share;
  }

  return {
    speak(face, share) {
      open[face](share);
      move(face, share);
    },
    close(face) {
      if (face === "bee") stretch(1);
      else open[face](0);
      move(face, 0);
    },
    greet({ wave, nod }) {
      for (const arm of forearms) turn(arm, wave, "-78 72");
      beeNod = nod;
    },
    lookBack(isBack) {
      const name = "night-dog-head";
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
      springs.catArm.speed += 250;
    },
    draw() {
      const { lookAcross, lookDown, catLeftEar, catRightEar, beeLeftEar, beeRightEar } = springs;
      const { catHead, catArm, dogHead, dogEar, beeHead } = springs;
      for (const head of heads.cat) tip(head, { down: -1.6, turn: -7, around: "0 14" }, catHead.at);
      for (const head of heads.dog) tip(head, { down: -1, turn: -5, around: "66 -52" }, dogHead.at);
      for (const head of heads.bee)
        tip(head, { down: -1.6, turn: 4, around: "0 40" }, beeHead.at, beeNod);
      for (const arm of dayArms) turn(arm, catArm.at, "-13 25");
      for (const arm of nightArms) turn(arm, catArm.at, "-10 26");
      for (const ear of dogEars.side) turn(ear, dogEar.at, "63 -81");
      for (const ear of dogEars.near) turn(ear, -dogEar.at, "81 -83");
      for (const ear of dogEars.far) turn(ear, dogEar.at, "56 -78");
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

const headSprings = { cat: "catHead", dog: "dogHead", bee: "beeHead" } as const;

interface Tip {
  readonly down: number;
  readonly turn: number;
  readonly around: string;
}

function tip(head: Element, by: Tip, share: number, nod = 0): void {
  const [down, degrees] = [nod + by.down * share, by.turn * share];
  setTransform(head, `translate(0 ${down.toFixed(2)}) rotate(${degrees.toFixed(2)} ${by.around})`);
}

function inside(parts: readonly SVGElement[], selector: string): readonly SVGElement[] {
  return parts.flatMap((part) => findAll(part, selector));
}
