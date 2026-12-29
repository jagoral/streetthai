import type { ReactNode } from "react";
import { Part } from "./part.tsx";

export interface FrontElephantProps {
  /** What it wears on its head, around the middle of its face. */
  children?: ReactNode;
}

/** It stands on 0, 0 and looks at the Learner. Its ears, its trunk and its eyes are parts of their own. */
export function FrontElephant({ children }: FrontElephantProps) {
  return (
    <>
      <path
        d="M-20 -22H-5V-3Q-5 0 -8 0H-17Q-20 0 -20 -3ZM5 -22H20V-3Q20 0 17 0H8Q5 0 5 -3Z"
        fill="#7d8ca6"
      />
      <path
        d="M-18 -2.500H-15M-12 -2.500H-9M9 -2.500H12M15 -2.500H18"
        stroke="#fff6e0"
        strokeWidth="2.600"
        strokeLinecap="round"
      />
      <path
        d="M-23 -30C-23 -50 -13 -57 0 -57S23 -50 23 -30C23 -18 17 -15 12 -15Q8 -21 0 -21T-12 -15C-17 -15 -23 -18 -23 -30Z"
        fill="#93a2b8"
      />
      <Part is="elephant-head" at={[0, -44]}>
        <Part is="elephant-ear-left" at={[-13, -4]}>
          <path d="M2 -10C-12 -21 -30 -12 -28 6C-27 19 -13 22 1 13Z" fill="#7d8ca6" />
          <path d="M-2 -6C-12 -13 -23 -7 -22 5C-21 13 -12 15 -3 9Z" fill="#dba9a4" />
        </Part>
        <Part is="elephant-ear-right" at={[13, -4]}>
          <path d="M-2 -10C12 -21 30 -12 28 6C27 19 13 22 -1 13Z" fill="#7d8ca6" />
          <path d="M2 -6C12 -13 23 -7 22 5C21 13 12 15 3 9Z" fill="#dba9a4" />
        </Part>
        <path
          d="M-18 -4C-18 -17 -11 -23 0 -23S18 -17 18 -4C18 8 10 13 0 13S-18 8 -18 -4Z"
          fill="#a7b4c8"
        />
        <path
          d="M-9 9C-13 12 -14 17 -12 21C-9 19 -7 15 -7 11ZM9 9C13 12 14 17 12 21C9 19 7 15 7 11Z"
          fill="#fff6e0"
        />
        <ellipse cx="-12.500" cy="4" rx="3" ry="2" fill="#d9a5a8" />
        <ellipse cx="12.500" cy="4" rx="3" ry="2" fill="#d9a5a8" />
        <Part is="elephant-trunk" at={[0, 2]}>
          <path
            d="M0 0C0 14 -2 22 2 27C5 31 12 30 12 24"
            fill="none"
            stroke="#8796ae"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d="M0 -2C0 14 -2 22 2 27C5 31 12 30 12 24"
            fill="none"
            stroke="#a7b4c8"
            strokeWidth="10.600"
            strokeLinecap="round"
          />
          <path
            d="M-3.500 9H3M-4 15H2.500M-3.500 21H3"
            stroke="#8796ae"
            strokeWidth="1.500"
            strokeLinecap="round"
          />
        </Part>
        <Part is="elephant-eyes" at={[0, -3]}>
          <ellipse cx="-9" rx="2.800" ry="3.300" fill="#33201c" />
          <ellipse cx="9" rx="2.800" ry="3.300" fill="#33201c" />
          <circle cx="-8.100" cy="-1.200" r="1" fill="#ffffff" />
          <circle cx="9.900" cy="-1.200" r="1" fill="#ffffff" />
        </Part>
        {children}
      </Part>
    </>
  );
}
