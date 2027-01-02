import type { ReactNode } from "react";
import { Box } from "./box.tsx";

export interface TwoDistancesProps {
  /** The cat, in front of both boxes. */
  children: ReactNode;
}

/** The place of "near" and of "far": one box a step away from the cat, and the same box far off on the hill. */
export function TwoDistances({ children }: TwoDistancesProps) {
  return (
    <>
      <path
        d="M-20 -24C20 -28 70 -32 104 -43C130 -52 160 -50 186 -41V0H-20Z"
        fill="var(--ground)"
      />
      <path
        d="M-20 -24C20 -28 70 -32 104 -43C130 -52 160 -50 186 -41"
        fill="none"
        stroke="var(--ground-edge)"
        strokeWidth="2"
      />
      <path d="M2 0C46 -14 96 -26 139 -45L143 -44C120 -22 92 -9 54 0Z" fill="var(--sand)" />
      <g className="far-box">
        <g transform="translate(142 -44) scale(.32)">
          <Box />
        </g>
      </g>
      <g className="near-box">
        <g transform="translate(97 -4) scale(.95)">
          <Box />
        </g>
      </g>
      {children}
    </>
  );
}
