import type { ReactNode } from "react";
import type { Act, Acts, Ease, Pose } from "./acting.ts";
import { Part } from "./part.tsx";

/**
 * How an animal on two legs holds itself, in degrees. A limb hangs straight down at 0 and goes forward, to the
 * right, with a minus. `near` is the side towards the Learner. The hip finds its height by itself, so that the
 * lower foot stands on the ground.
 */
export interface Stance {
  readonly x?: number;
  /** How far it is off the ground. */
  readonly up?: number;
  readonly lean?: number;
  readonly head?: number;
  readonly nearArm?: Limb;
  readonly farArm?: Limb;
  readonly nearLeg?: Limb;
  readonly farLeg?: Limb;
  /** The turn of a foot, flat on the ground without one. */
  readonly nearFoot?: number;
  readonly farFoot?: number;
  readonly tail?: number;
}

/** The angle of the upper part, and the bend of the elbow or the knee. */
export type Limb = readonly [upper: number, bend: number];

export type StanceKey = readonly [at: number, stance: Stance, ease?: Ease | undefined];

export interface BodyProps {
  /** The first part of the names of its acts. */
  name: string;
  coat: string;
  shade: string;
  belly: string;
  head: ReactNode;
  tail?: ReactNode;
  /** The colour of its shorts and of their edge. */
  shorts?: readonly [cloth: string, edge: string];
  shoe?: string;
  hand?: string;
  /** The colour of the bands around its upper arms. */
  bands?: string;
  /** What it wears on its chest or its back, behind the near arm. */
  worn?: ReactNode;
  /** What stands behind its body, such as a backpack. */
  behind?: ReactNode;
  nearHand?: ReactNode;
  farHand?: ReactNode;
}

/** An animal that stands on two legs and looks to the right, with joints like a puppet. Its feet stand on 0. */
export function Body(props: BodyProps) {
  const { name, coat, shade, belly, head, tail, shorts, shoe, worn, behind } = props;
  const cloth = shorts?.[0] ?? coat;
  return (
    <Part is={`${name}-way`}>
      <Part is={`${name}-lean`}>
        {tail !== undefined && (
          <Part is={`${name}-tail`} at={[-8, -4]}>
            {tail}
          </Part>
        )}
        {behind}
        <Arm
          name={`${name}-far-arm`}
          x={5}
          colour={shade}
          hand={props.hand ?? shade}
          held={props.farHand}
          band={props.bands}
        />
      </Part>
      <Leg name={`${name}-far-leg`} colour={shade} shoe={shoe ?? shade} shorts={shorts} isFar />
      <Part is={`${name}-lean`}>
        <ellipse cy="-13" rx="11" ry="14" fill={coat} />
        <ellipse cx="4.5" cy="-12.500" rx="6" ry="9.500" fill={belly} />
      </Part>
      <Leg name={`${name}-near-leg`} colour={coat} shoe={shoe ?? coat} shorts={shorts} />
      <Part is={`${name}-lean`}>
        {shorts !== undefined && (
          <>
            <path d="M-10.500 -6H10.500Q10 4 5 5H-5Q-10 4 -10.500 -6Z" fill={cloth} />
            <path
              d="M-10.500 -5.500H10.500"
              stroke={shorts[1]}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        )}
        {worn}
        <Part is={`${name}-head`} at={[2, -25]}>
          <g transform="translate(0 -9) scale(.76)">{head}</g>
        </Part>
        <Arm
          name={`${name}-near-arm`}
          x={-2}
          colour={coat}
          hand={props.hand ?? coat}
          held={props.nearHand}
          band={props.bands}
          isNear
        />
      </Part>
    </Part>
  );
}

/** The acts of a body. What a stance leaves out stays as it was. */
export function bodyActs(
  name: string,
  start: Stance,
  first: readonly StanceKey[],
  second: readonly StanceKey[] = [],
): Acts {
  const from = { ...standing, ...start };
  const [one, afterOne] = fill(from, first);
  const [two] = fill(afterOne, second);
  const isWagging = [start, ...[...first, ...second].map(([, stance]) => stance)].some(
    ({ tail }) => tail !== undefined,
  );
  const moved = joints.filter(([joint]) => joint !== "tail" || isWagging);
  const acts = moved.map(([joint, read]): [string, Act] => [
    `${name}-${joint}`,
    {
      0: read(from),
      1: one.map(([at, stance, ease]) => [at, read(stance), ease] as const),
      2: two.map(([at, stance, ease]) => [at, read(stance), ease] as const),
    },
  ]);
  return Object.fromEntries(acts);
}

const thigh = 15;
const shin = 14;
const sole = 3.3;

const standing: Full = {
  x: 0,
  up: 0,
  lean: 0,
  head: 0,
  nearArm: [8, -12],
  farArm: [-10, -14],
  nearLeg: [3, 0],
  farLeg: [-4, 2],
  tail: 0,
};

const joints: readonly (readonly [string, (stance: Full) => Pose])[] = [
  ["way", (s) => ({ x: s.x, y: -Math.max(reach(s.nearLeg), reach(s.farLeg)) - sole - s.up })],
  ["lean", (s) => ({ r: s.lean })],
  ["head", (s) => ({ r: s.head })],
  ["tail", (s) => ({ r: s.tail })],
  ["near-arm", (s) => ({ r: s.nearArm[0] })],
  ["near-arm-bend", (s) => ({ r: s.nearArm[1] })],
  ["far-arm", (s) => ({ r: s.farArm[0] })],
  ["far-arm-bend", (s) => ({ r: s.farArm[1] })],
  ["near-leg", (s) => ({ r: s.nearLeg[0] })],
  ["near-leg-bend", (s) => ({ r: s.nearLeg[1] })],
  ["near-leg-foot", (s) => ({ r: s.nearFoot ?? -s.nearLeg[0] - s.nearLeg[1] })],
  ["far-leg", (s) => ({ r: s.farLeg[0] })],
  ["far-leg-bend", (s) => ({ r: s.farLeg[1] })],
  ["far-leg-foot", (s) => ({ r: s.farFoot ?? -s.farLeg[0] - s.farLeg[1] })],
];

interface ArmProps {
  name: string;
  x: number;
  colour: string;
  hand: string;
  held: ReactNode;
  band: string | undefined;
  isNear?: boolean;
}

function Arm({ name, x, colour, hand, held, band, isNear = false }: ArmProps) {
  return (
    <Part is={name} at={[x, isNear ? -20 : -21]}>
      <path d="M0 0V10.500" stroke={colour} strokeWidth="6.200" strokeLinecap="round" />
      {band !== undefined && (
        <path d="M-3.600 5H3.600M-3 5L-5.500 11" stroke={band} strokeWidth="2.600" />
      )}
      <Part is={`${name}-bend`} at={[0, 10.5]}>
        <path d="M0 0V8" stroke={colour} strokeWidth="5.800" strokeLinecap="round" />
        <g transform="translate(0 10.500)">
          <circle r="3.900" fill={hand} />
          {held}
        </g>
      </Part>
    </Part>
  );
}

interface LegProps {
  name: string;
  colour: string;
  shoe: string;
  shorts: BodyProps["shorts"];
  isFar?: boolean;
}

function Leg({ name, colour, shoe, shorts, isFar = false }: LegProps) {
  return (
    <Part is={name}>
      <path d={`M0 0V${thigh}`} stroke={colour} strokeWidth="8" strokeLinecap="round" />
      <Part is={`${name}-bend`} at={[0, thigh]}>
        <path d={`M0 0V${shin - 1}`} stroke={colour} strokeWidth="7.400" strokeLinecap="round" />
        <Part is={`${name}-foot`} at={[0, shin]}>
          <path
            d="M-4.500 3.300V-1Q-4.500 -3.500 0 -3.500Q3 -3.500 5 -2Q10.500 -1 10.500 3.300Z"
            fill={shoe}
          />
        </Part>
      </Part>
      {shorts !== undefined && (
        <>
          <path d="M0 0V9" stroke={shorts[0]} strokeWidth="13" />
          <path d="M0 7.500V9.300" stroke={shorts[1]} strokeWidth="13" />
          <circle r="6.500" fill={shorts[0]} />
          {isFar && <path d="M0 0V9.300" stroke="#1d2430" strokeWidth="13" opacity=".14" />}
        </>
      )}
    </Part>
  );
}

type Full = Required<Omit<Stance, "nearFoot" | "farFoot">> & Pick<Stance, "nearFoot" | "farFoot">;

function fill(from: Full, keys: readonly StanceKey[]) {
  let stance = from;
  const filled = keys.map(([at, change, ease = "inOut"]) => {
    const { nearFoot: _near, farFoot: _far, ...kept } = stance;
    stance = { ...kept, ...change };
    return [at, stance, ease] as const;
  });
  return [filled, stance] as const;
}

function reach([upper, bend]: Limb): number {
  return thigh * cosine(upper) + shin * cosine(upper + bend);
}

function cosine(degrees: number): number {
  return Math.cos((degrees * Math.PI) / 180);
}
