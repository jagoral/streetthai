import type { ReactNode } from "react";
import { partClass } from "./acting.ts";

export interface PartProps {
  /** The name of its act. */
  is: string;
  /** The point it turns around, where its own 0, 0 is. */
  at?: readonly [x: number, y: number];
  children: ReactNode;
}

/** A piece of a drawing that moves on its own. */
export function Part({ is, at, children }: PartProps) {
  const part = <g className={partClass(is)}>{children}</g>;
  return at === undefined ? part : <g transform={`translate(${at[0]} ${at[1]})`}>{part}</g>;
}
