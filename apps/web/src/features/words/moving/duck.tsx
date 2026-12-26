import type { ReactNode } from "react";

export interface DuckProps {
  /** What it carries, in the units of the duck. */
  children?: ReactNode;
}

/** It sits on the line 28 and looks to the right. */
export function Duck({ children }: DuckProps) {
  return (
    <>
      <path
        d="M-34 4C-20 10 -6 2 0 -8C-8 -18 -4 -36 12 -36C27 -36 34 -24 30 -13C28 -6 32 0 32 8C32 22 18 28 2 28C-18 28 -32 20 -34 4Z"
        fill="#ffd83d"
      />
      <path
        d="M30 -13C28 -6 32 0 32 8C32 22 18 28 2 28C-18 28 -32 20 -34 4C-26 22 18 22 22 2C22 -6 26 -10 30 -13Z"
        fill="#e0c42c"
      />
      <path d="M-18 6C-8 4 4 4 12 8C8 18 -10 20 -18 6Z" fill="#c9ab1e" />
      <path d="M29 -26L45 -21C45 -17 38 -15 30 -16Z" fill="#e0944a" className="duck-beak" />
      {children}
      <g className="duck-eye">
        <circle cx="17" cy="-24" r="4" fill="#33201c" />
        <circle cx="18.5" cy="-25.5" r="1.3" fill="#ffffff" />
      </g>
    </>
  );
}
