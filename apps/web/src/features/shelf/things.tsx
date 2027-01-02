import type { ActingThing } from "@streetthai/talk/acts";
import type { ComponentType } from "react";
import { Mango } from "../acts/mango.tsx";

export interface ThingProps {
  name: ActingThing | undefined;
  /** Whether a paw pushes it: then its left edge is where that of a mango is. */
  isPushed?: boolean;
}

/** A thing that a line is about. It stands on the line 0, and without a drawing of its own it is a mango. */
export function Thing({ name, isPushed = false }: ThingProps) {
  const [, Drawing, reach] = drawings.find(([thing]) => thing === name) ?? mango;
  return (
    <g transform={isPushed ? `translate(${reach - mangoReach} 0)` : undefined}>
      <Drawing />
    </g>
  );
}

/** The things that have a drawing here. */
export const drawnThings = (): readonly ActingThing[] => drawings.map(([thing]) => thing);

function WholeMango() {
  return <Mango hasLeaf />;
}

function Chilli() {
  return (
    <g transform="translate(0 -6)">
      <path d="M-17 2C-12 9 2 9 16 -3C6 1 -4 -3 -9 -6C-14 -7 -19 -3 -17 2Z" fill="#5ea845" />
      <path d="M-17 2C-12 9 2 9 16 -3C6 4 -6 4 -15 -1Z" fill="#478735" />
      <path
        d="M-14 -4C-18 -7 -20 -10 -20 -14"
        fill="none"
        stroke="#7a9a3a"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}

/** A carrier bag with two loops, and nothing in it. */
function Bag() {
  return (
    <g transform="translate(0 -49)">
      <path
        d="M-10.800 15C-10.600 7.500 -5.200 1 -3.600 -2L-1.400 1C-2.200 4 -7.400 9 -7.200 15ZM10.800 15C10.600 7.500 5.200 1 3.600 -2L1.400 1C2.200 4 7.400 9 7.200 15Z"
        fill="#a9c7d6"
      />
      <path
        d="M-11 14Q0 9 11 14C18 24 21 36 18 47Q0 52 -18 47C-21 36 -18 24 -11 14Z"
        fill="#ffffff"
      />
      <path
        d="M11 14C18 24 21 36 18 47Q12 49 6 49.500C11 38 10 26 5 12.500Q9 13 11 14Z"
        fill="#c4d8e2"
      />
    </g>
  );
}

function Rice() {
  return (
    <>
      <path d="M-21 -17C-17 -28 -6 -28 0 -24C6 -29 17 -28 21 -17Z" fill="#fdf0d8" />
      <path d="M-26 -18H26C24 -5 14 0 8 0H-8C-14 0 -24 -5 -26 -18Z" fill="#ffffff" />
      <path d="M12 -18H26C24 -5 14 0 8 0H0C8 -3 12 -9 12 -18Z" fill="#ccd8e6" />
      <path d="M-25 -13H25L24 -9H-24Z" fill="#7fa3cf" />
    </>
  );
}

function Ice() {
  return (
    <>
      <Cube x={-9} y={0} fill="#eef6fd" shade="#b9d3ea" />
      <Cube x={10} y={0} fill="#eef6fd" shade="#b9d3ea" />
      <Cube x={1} y={-17} fill="#eef6fd" shade="#b9d3ea" />
    </>
  );
}

/** Two lumps on a spoon. */
function Sugar() {
  return (
    <>
      <path d="M8 -4L40 -13" stroke="#93a2b8" strokeWidth="3.500" strokeLinecap="round" />
      <path d="M-20 -8H16C14 -1 6 0 -2 0S-18 -1 -20 -8Z" fill="#93a2b8" />
      <Cube x={-9} y={-7} fill="#ffffff" shade="#dbe2ec" />
      <Cube x={7} y={-7} fill="#ffffff" shade="#dbe2ec" />
    </>
  );
}

/** A sprig that lies on its side. */
function Coriander() {
  return (
    <g transform="translate(-20 -18) rotate(78)">
      <path
        d="M0 0C0 -10 0 -16 0 -25M0 -10C-4 -16 -8 -18 -13 -20M0 -10C4 -16 8 -18 13 -20"
        fill="none"
        stroke="#478735"
        strokeWidth="2.800"
        strokeLinecap="round"
      />
      <path d={leaf} transform="translate(0 -24)" fill="#5ea845" />
      <path d={leaf} transform="translate(-13 -19) rotate(-50) scale(.8)" fill="#5ea845" />
      <path d={leaf} transform="translate(13 -19) rotate(50) scale(.8)" fill="#478735" />
    </g>
  );
}

const leaf =
  "M0 3C-5 3 -12 0 -13 -6C-13 -10 -9 -11 -7 -10C-8 -16 -4 -19 0 -19S8 -16 7 -10C9 -11 13 -10 13 -6C12 0 5 3 0 3Z";

interface CubeProps {
  x: number;
  y: number;
  fill: string;
  shade: string;
}

function Cube({ x, y, fill, shade }: CubeProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-8" y="-16" width="16" height="16" rx="3" fill={fill} />
      <path d="M2 -16H5Q8 -16 8 -13V-3Q8 0 5 0H2Z" fill={shade} />
    </g>
  );
}

/** How far a thing reaches to the left. */
const mangoReach = 13;

const mango = ["mango", WholeMango, mangoReach] as const;

const drawings: readonly (readonly [ActingThing, ComponentType, reach: number])[] = [
  mango,
  ["bag", Bag, 20],
  ["chilli", Chilli, 20],
  ["coriander", Coriander, 20],
  ["ice", Ice, 17],
  ["rice", Rice, 26],
  ["sugar", Sugar, 20],
];
