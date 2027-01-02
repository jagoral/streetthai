import type { ReactNode } from "react";
import { DogHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";

export interface SideDogProps {
  /** What lies over its face, around the middle of its head. */
  face: ReactNode;
  /** What it has in place of its tail for a while. */
  rotor?: ReactNode;
}

/** It stands on the line 0 on four legs, from its tail at -46 to its nose at 58, and looks to the right. */
export function SideDog({ face, rotor }: SideDogProps) {
  return (
    <>
      <Part is="tail" at={[-32, -34]}>
        <path
          d="M2 2C-8 -2 -14 -12 -12 -22"
          fill="none"
          stroke="#8a6248"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </Part>
      {rotor}
      <Leg name="back-far" x={-20} colour="#cdbda8" />
      <Leg name="front-far" x={22} colour="#cdbda8" />
      <path
        d="M-36 -28C-36 -42 -24 -44 0 -43C20 -42 32 -40 32 -26C32 -14 20 -13 0 -13S-36 -13 -36 -28Z"
        fill="#e8dccb"
      />
      <path
        d="M-34 -20C-24 -15 10 -15 31 -22C28 -13 16 -13 0 -13C-18 -13 -30 -13 -34 -20Z"
        fill="#d6c7b2"
      />
      <path d="M-22 -43C-8 -45 2 -42 2 -35C0 -27 -18 -28 -24 -35Z" fill="#8a6248" />
      <Leg name="back-near" x={-28} colour="#e8dccb" />
      <Leg name="front-near" x={14} colour="#e8dccb" />
      <Part is="head" at={[30, -42]}>
        <path
          d="M-12 7Q-2 14 9 9"
          fill="none"
          stroke="#d9543f"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g transform="translate(4 -10) scale(1.14)">
          <DogHead />
          {face}
        </g>
      </Part>
    </>
  );
}

interface LegProps {
  name: string;
  x: number;
  colour: string;
}

function Leg({ name, x, colour }: LegProps) {
  return (
    <Part is={name} at={[x, -18]}>
      <path d="M0 0V13.300" stroke={colour} strokeWidth="9.500" strokeLinecap="round" />
    </Part>
  );
}
