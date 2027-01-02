import type { ReactNode, Ref } from "react";
import styles from "./shelf.css?inline";

/** It stands while the voice speaks, acts once after it, or shows in one still picture what it would do. */
export type ShelfPose = "waits" | "acts" | "still";

export interface ShelfDrawingProps {
  ref?: Ref<SVGSVGElement>;
  children: ReactNode;
}

/** The shelf as one picture, 300 wide and 108 high. What is drawn beyond that fills a wider shelf. */
export function ShelfDrawing({ ref, children }: ShelfDrawingProps) {
  return (
    <>
      <style href="shelf" precedence="acts">
        {styles}
      </style>
      <svg ref={ref} viewBox="0 0 300 108" className="shelf-drawing">
        {children}
      </svg>
    </>
  );
}

export interface WallProps {
  ink: "blue" | "leaf" | "lilac" | "rose";
  /** Where its floor begins. Without one a table stands before the wall. */
  floor?: number;
}

export function Wall({ ink, floor }: WallProps) {
  return (
    <g data-ink={ink}>
      <rect x="-60" y="-60" width="420" height="230" className="shelf-wall" />
      {floor !== undefined && (
        <rect x="-60" y={floor} width="420" height="90" className="shelf-floor" />
      )}
    </g>
  );
}

export interface TableProps {
  from: number;
  to: number;
  top: number;
  legs: number;
}

export function Table({ from, to, top, legs }: TableProps) {
  const [under, foot] = [top + 6, top + legs];
  return (
    <>
      <path
        d={`M${from + 10} ${under}L${from + 6} ${foot}H${from + 13}L${from + 18} ${under}ZM${to - 10} ${under}L${to - 6} ${foot}H${to - 13}L${to - 18} ${under}Z`}
        className="shelf-legs"
      />
      <rect x={from} y={top} width={to - from} height="8" rx="3" className="shelf-top" />
    </>
  );
}
