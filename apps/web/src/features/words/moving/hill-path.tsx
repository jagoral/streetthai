import type { ReactNode } from "react";

export interface HillPathProps {
  /** What walks on the path, in front of the hill. */
  children: ReactNode;
}

/** A path that leads over a hill, away from whoever looks at it. */
export function HillPath({ children }: HillPathProps) {
  return (
    <>
      <path d="M-20 0V-36C20 -47 52 -50 83 -50S146 -47 186 -36V0Z" fill="var(--ground)" />
      <path
        d="M-20 -36C20 -47 52 -50 83 -50S146 -47 186 -36"
        fill="none"
        stroke="var(--ground-edge)"
        strokeWidth="2"
      />
      <path
        d="M36 0C52 -20 70 -34 79.500 -49.500H86.500C96 -34 114 -20 130 0Z"
        fill="var(--sand)"
      />
      {children}
    </>
  );
}
