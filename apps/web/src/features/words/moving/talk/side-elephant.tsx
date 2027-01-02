import type { ReactNode } from "react";
import { ElephantHead } from "../hobbies/elephant-head.tsx";
import { Part } from "../hobbies/part.tsx";

export interface SideElephantProps {
  /** What lies over its face, around the middle of its head. */
  children?: ReactNode;
}

/** It stands on the line 0, from its tail at 0 to its trunk at 110, and looks to the right. */
export function SideElephant({ children }: SideElephantProps) {
  return (
    <>
      <path d="M9 -44C-1 -42 -3 -32 1 -24" fill="none" stroke="#7d8ca6" strokeWidth="3.600" />
      <path d="M1 -25L-2 -17L5 -19Z" fill="#5f6d85" />
      <path
        d="M28 -22H41V-3Q41 0 38 0H31Q28 0 28 -3ZM58 -22H71V-3Q71 0 68 0H61Q58 0 58 -3Z"
        fill="#6c7b95"
      />
      <path
        d="M7 -34C7 -53 22 -59 42 -59C64 -59 78 -52 79 -34V-3Q79 0 76 0H66Q63 0 63 -3V-15Q44 -10 25 -15V-3Q25 0 22 0H12Q9 0 9 -3Z"
        fill="#93a2b8"
      />
      <path
        d="M11.500 -2.500H14.500M18 -2.500H21M66 -2.500H69M72.500 -2.500H75.500"
        stroke="#fff6e0"
        strokeWidth="2.600"
        strokeLinecap="round"
      />
      <Part is="head" at={[80, -48]}>
        <g transform="scale(1.18)">
          <ElephantHead />
          {children}
        </g>
      </Part>
    </>
  );
}
