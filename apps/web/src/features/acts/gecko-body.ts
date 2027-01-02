import {
  armpit,
  back,
  backMarks,
  belly,
  headSize,
  headTilt,
  limbDrawn,
  limbs,
  ring,
  skull,
  spine,
  tailRings,
  tailRoot,
  tailShade,
  tailTip,
  turned,
  written,
  type Bone,
  type Foot,
  type Point,
  type Spine,
} from "./gecko-shapes.ts";
import type { FootNow, GeckoPose } from "./gecko-walk.ts";

export interface GeckoBody {
  /** The very element that it moves. Another drawing has another one. */
  readonly figure: Element;
  draw(pose: GeckoPose): void;
}

/** The parts of the gecko in the drawing of his small wall, once they are in the page. */
export function bodyIn(wall: Element): GeckoBody | undefined {
  const figure = wall.querySelector('[data-part="gecko"]');
  const shadow = wall.querySelector('[data-part="gecko-shadow"]');
  if (figure === null || shadow === null) return undefined;
  const [his, thrown] = [partsOf(figure), partsOf(shadow)];
  return {
    figure,
    draw(pose) {
      const { x, y, angle, size } = pose.standing;
      const place = (dx: number, dy: number) =>
        `translate(${fine(x + dx)} ${fine(y + dy)}) rotate(${angle}) scale(${size})`;
      figure.setAttribute("transform", place(0, 0));
      shadow.setAttribute("transform", place(-2.5, 4));
      const trunk = trunkOf(pose);
      const arms = footNames.map((foot) => [foot, pose.feet[foot]] as const);
      for (const [foot, now] of arms) {
        const limb = limbOf(foot, now, pose.bend);
        drawLimb(his.limbs[foot], limb);
        const isUp = now.lift > 0;
        drawLimb(thrown.limbs[foot], isUp ? limbOf(foot, farther(now), pose.bend) : limb);
      }
      for (const parts of [his, thrown]) drawTrunk(parts, trunk, pose);
    },
  };
}

interface Parts {
  readonly limbs: Readonly<Record<Foot, LimbParts>>;
  readonly trunk: readonly Element[];
  readonly marks: readonly Element[];
  readonly tail: readonly Element[];
  readonly tailEnd: Element;
  readonly headJoint: Element;
  readonly skull: Element;
  readonly eyes: Element | null;
  readonly pupil: Element | null;
}

interface LimbParts {
  readonly joint: Element;
  readonly paths: readonly Element[];
  readonly foot: Element;
}

interface LimbNow {
  readonly joint: string;
  readonly paths: readonly string[];
  readonly foot: string;
}

interface TrunkNow {
  readonly trunk: readonly string[];
  readonly marks: readonly string[];
  readonly tail: readonly string[];
  readonly tailEnd: Point;
  readonly head: string;
  readonly skull: string;
}

const footNames = ["armNear", "armFar", "legNear", "legFar"] as const satisfies readonly Foot[];

const bodyEnd = 142;

/** To which side a shoulder or a hip goes while the back bends. */
const leadOf: Readonly<Record<Foot, number>> = {
  armNear: 4.5,
  armFar: -4.5,
  legNear: -4.5,
  legFar: 4.5,
};

function partsOf(figure: Element): Parts {
  const limb = (name: string): LimbParts => {
    const part = found(figure, `[data-part="${name}"]`);
    return {
      joint: jointOf(part),
      paths: [...part.querySelectorAll(":scope > path")],
      foot: found(part, ":scope > g"),
    };
  };
  const [tail, head] = [found(figure, '[data-part="tail"]'), found(figure, '[data-part="head"]')];
  return {
    limbs: {
      armNear: limb("arm-near"),
      armFar: limb("arm-far"),
      legNear: limb("leg-near"),
      legFar: limb("leg-far"),
    },
    trunk: [...figure.querySelectorAll('[data-part="trunk"] > path')],
    marks: [...figure.querySelectorAll(":scope > ellipse")],
    tail: [...tail.querySelectorAll(":scope > path")],
    tailEnd: found(tail, ":scope > circle:nth-of-type(2)"),
    headJoint: jointOf(head),
    skull: found(head, ":scope > path"),
    eyes: head.querySelector('[data-part="eyes"]'),
    pupil: head.querySelector('[data-part="eyes"] > g'),
  };
}

function limbOf(foot: Foot, { at, lift }: FootNow, bend: number): LimbNow {
  const { bones, toes, size } = limbs[foot];
  const shift: Point = [leadOf[foot] * bend, bowOf(bones[0][0], bend)];
  const bent = reaching(bones, at, shift);
  const { skin, shade, foot: end } = limbDrawn(bent);
  return {
    joint: `translate(${fine(bent[0][0])} ${fine(bent[0][1])})`,
    paths: [skin, shade],
    foot: `translate(${fine(end[0])} ${fine(end[1])}) rotate(${toes}) scale(${fine(size * (1 + lift * 0.13))})`,
  };
}

/** Two bones from a joint to the foot. The elbow stays on the side on which it is drawn. */
function reaching(
  [joint, elbow, foot]: readonly [Bone, Bone, Bone],
  target: Point,
  shift: Point,
): readonly [Bone, Bone, Bone] {
  const [x, y] = [joint[0] + shift[0], joint[1] + shift[1]];
  const far = Math.max(12, Math.hypot(target[0] - x, target[1] - y));
  const upper = Math.hypot(elbow[0] - joint[0], elbow[1] - joint[1]);
  const lower = Math.hypot(foot[0] - elbow[0], foot[1] - elbow[1]);
  const stretch = Math.max(1, far / ((upper + lower) * 0.995));
  const [a, b] = [upper * stretch, lower * stretch];
  const along = (a * a - b * b + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(0, a * a - along * along));
  const [ux, uy] = [(target[0] - x) / far, (target[1] - y) / far];
  const side = Math.sign(
    (foot[0] - joint[0]) * (elbow[1] - joint[1]) - (foot[1] - joint[1]) * (elbow[0] - joint[0]),
  );
  return [
    [x, y, joint[2]],
    [x + ux * along - uy * out * side, y + uy * along + ux * out * side, elbow[2]],
    [target[0], target[1], foot[2]],
  ];
}

/** A point of his tail on the wall, `along` from 0 at its root to 1 at its tip. */
export function pointOfTail({ sway, standing }: GeckoPose, along: number): Point {
  const [x, y] = swungTail(sway).at(along, 0);
  const [rootX, rootY] = [-bodyEnd, 5];
  const [a, b] = turned([(x + rootX) * standing.size, (y + rootY) * standing.size], standing.angle);
  return [standing.x + a, standing.y + b];
}

function swungTail(sway: number): Spine {
  const bones = [...tailRoot, ...tailTip];
  return spine(
    bones.map(([x, y, thick], i) => {
      const [a, b] = turned([x, y], sway * (5 + (13 * i) / (bones.length - 1)));
      return [a, b, thick];
    }),
  );
}

function trunkOf({ bend, sway, nod, feet }: GeckoPose): TrunkNow {
  const body = spine(back.map(([x, y, thick]) => [x, y + bowOf(x, bend), thick]));
  const tail = swungTail(sway);
  const { bones: arm } = limbs.armNear;
  const shift: Point = [leadOf.armNear * bend, bowOf(arm[0][0], bend)];
  const tilt = headTilt + nod - bend * 2.2;
  return {
    trunk: [
      body.strip(0, 1, -1, 1),
      armpit(reaching(arm, feet.armNear.at, shift), 0.56),
      belly(body),
    ],
    marks: backMarks.map(
      ([along, side]) => `translate(${written(body.at(along, side))}) rotate(-6)`,
    ),
    tail: [
      tail.strip(0, 1, -1, 1, 13),
      tailShade(tail),
      ...tailRings.map((one) => ring(tail, one)),
    ],
    tailEnd: [tail.end[0], tail.end[1]],
    head: `translate(0 0) rotate(${fine(tilt)}) scale(${headSize})`,
    skull: skull(tilt, headSize),
  };
}

function bowOf(x: number, bend: number): number {
  return bend * 12 * Math.sin(Math.PI * Math.min(1, Math.max(0, -x / bodyEnd)));
}

/** The shadow of a foot in the air falls farther away. */
function farther({ at: [x, y], lift }: FootNow): FootNow {
  return { at: [x - lift * 9, y + lift * 16], lift };
}

function drawLimb({ joint, paths, foot }: LimbParts, now: LimbNow): void {
  joint.setAttribute("transform", now.joint);
  setEach(paths, "d", now.paths);
  foot.setAttribute("transform", now.foot);
}

function drawTrunk(parts: Parts, now: TrunkNow, { look, lid }: GeckoPose): void {
  setEach(parts.trunk, "d", now.trunk);
  setEach(parts.marks, "transform", now.marks);
  setEach(parts.tail, "d", now.tail);
  parts.tailEnd.setAttribute("cx", `${fine(now.tailEnd[0])}`);
  parts.tailEnd.setAttribute("cy", `${fine(now.tailEnd[1])}`);
  parts.headJoint.setAttribute("transform", now.head);
  parts.skull.setAttribute("d", now.skull);
  parts.eyes?.setAttribute("transform", `scale(1 ${fine(lid)})`);
  parts.pupil?.setAttribute(
    "transform",
    `translate(${fine((look[0] + lookDrawn[0]) * eyeSize)} ${fine((look[1] + lookDrawn[1]) * eyeSize)})`,
  );
}

const lookDrawn: Point = [-3, 1];
const eyeSize = 17 / 14.8;

function setEach(elements: readonly Element[], name: string, values: readonly string[]): void {
  for (const [i, element] of elements.entries()) element.setAttribute(name, values[i] ?? "");
}

function jointOf(part: Element): Element {
  if (part.parentElement === null) throw new MissingPartError("a joint");
  return part.parentElement;
}

function found(inside: Element, selector: string): Element {
  const element = inside.querySelector(selector);
  if (element === null) throw new MissingPartError(selector);
  return element;
}

class MissingPartError extends Error {
  constructor(part: string) {
    super(`The drawing of the gecko has no ${part}`);
    this.name = "MissingPartError";
  }
}

function fine(value: number): number {
  return Number(value.toFixed(2));
}
