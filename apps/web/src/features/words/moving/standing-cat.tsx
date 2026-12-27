import type { ReactNode } from "react";
import { CatFace } from "./cat-face.tsx";

const coat = "#f0b368";
const dark = "#d9924a";

export interface StandingCatProps {
  /** What it wears on its head, around the middle of its face. */
  children?: ReactNode;
}

/** The cat stands on the point 0, 0 and looks at the Learner. Its arms hang down until a drawing turns them. */
export function StandingCat({ children }: StandingCatProps) {
  return (
    <>
      <path
        d="M-9 -12C-22 -10 -24 -22 -21 -30"
        fill="none"
        stroke={dark}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M-6 -14V-4M6 -14V-4"
        stroke={coat}
        strokeWidth="8"
        strokeLinecap="round"
        className="standing-legs"
      />
      <ellipse cx="-7.500" cy="-2.500" rx="6" ry="3" fill={coat} />
      <ellipse cx="7.500" cy="-2.500" rx="6" ry="3" fill={coat} />
      <ellipse cx="0" cy="-23" rx="13" ry="13.500" fill={coat} />
      <ellipse cx="0" cy="-20" rx="7.500" ry="8.500" fill="#fdf0d8" />
      <Arm x={-10} className="cat-arm-left" />
      <Arm x={10} className="cat-arm-right" />
      <g transform="translate(0 -46) scale(.86)">
        <g className="standing-head">
          <CatFace />
          {children}
        </g>
      </g>
    </>
  );
}

interface ArmProps {
  x: number;
  className: string;
}

function Arm({ x, className }: ArmProps) {
  return (
    <g transform={`translate(${x} -30)`}>
      <g className={className}>
        <path d="M0 0V14" stroke={dark} strokeWidth="6" strokeLinecap="round" />
      </g>
    </g>
  );
}
