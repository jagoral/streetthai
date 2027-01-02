import type { ReactNode } from "react";
import { CatFace } from "../words/moving/cat-face.tsx";
import { pileSizes, type TablePose } from "./acts.ts";
import styles from "./mango-table.css?inline";

export interface MangoTableProps {
  pose: TablePose;
}

/**
 * A mango on the Learner's own table, and the cat that does what their line says. It lies over the small wall of the
 * gecko, in the coordinates of that picture.
 */
export function MangoTable({ pose }: MangoTableProps) {
  const { likes, nods, refusals, pile, before, piles, moving } = pose;
  const isHolding = likes > 0;
  const isBuried = pile === pileSizes.at(-1);
  return (
    <>
      <style href="mango-table" precedence="acts">
        {styles}
      </style>
      <svg
        aria-hidden="true"
        data-slot="mango-table"
        data-holds={isHolding}
        data-refuses={!isHolding && refusals > 0}
        data-moves={moving}
        data-eyes={isBuried ? "wide" : isHolding ? "shut" : "half"}
        viewBox="0 0 342 262"
        className="absolute inset-0 size-full"
      >
        <path
          d="M168 212L164 252H171L176 212ZM248 212L252 252H245L240 212Z"
          className="table-legs"
        />
        <g transform="translate(180 206) scale(.84)">
          <g className="table-cat">
            <CatBody />
            <g key={`${nods} ${likes}`} className="table-cat-head">
              <g transform="translate(0 -46) scale(.86)">
                <CatFace />
                <HalfLids />
              </g>
            </g>
          </g>
        </g>
        <rect x="158" y="206" width="100" height="8" rx="3" className="table-top" />
        <g className="table-mango">
          <g key={likes} className="table-mango-held">
            <Mango hasLeaf />
          </g>
        </g>
        <g transform="translate(180 206) scale(.84)">
          <g className="table-cat">
            <path d="M-10 -30V-16" className="table-arm table-arm-left" />
            <path d="M10 -30V-16" className="table-arm table-arm-right" />
          </g>
        </g>
        {places.slice(0, pile).map(([x, y], place) => (
          <g key={`${piles} ${place}`} transform={`translate(${218 + x} ${198 - y})`}>
            <g
              data-slot="fallen-mango"
              data-falls={place >= before}
              style={{ animationDelay: `${(place - before) * 60}ms` }}
            >
              <g transform={`rotate(${((place * 47) % 50) - 25}) scale(.5)`}>
                <Mango />
              </g>
            </g>
          </g>
        ))}
      </svg>
    </>
  );
}

/** Where the things of a pile lie, from the table up, in the order in which they fall. */
const places: readonly (readonly [x: number, y: number])[] = [
  [0, 0],
  [-15, 0],
  [15, 0],
  [-8, 11],
  [8, 11],
  [30, 0],
  [-30, 0],
  [22, 11],
  [0, 22],
  [15, 22],
  [-22, 11],
  [-15, 22],
  [7, 33],
  [-7, 33],
  [0, 44],
  [29, 20],
];

interface MangoProps {
  hasLeaf?: boolean;
}

function Mango({ hasLeaf = false }: MangoProps): ReactNode {
  return (
    <>
      <path
        d="M4.500 -16.500C14 -16 18.500 -6 14 3C9.500 11.500 -3 16.500 -12.500 14C-16 12.500 -15.500 9 -12.800 6.200C-10 3 -12.500 -1.500 -10 -7.500C-7.500 -13 -1.500 -16.500 4.500 -16.500Z"
        fill="#ffb938"
      />
      <path
        d="M14 3C9.500 11.500 -3 16.500 -12.500 14C-15 13 -15.300 11 -14.500 9C-4 10.500 8 5.500 14 -6.500C16.500 -3.500 16 -.5 14 3Z"
        fill="#ee8f2a"
      />
      {hasLeaf && <path d="M3.500 -16L2.500 -20.500L5 -21L6 -16Z" fill="#8c5a4e" />}
      {hasLeaf && (
        <path
          d="M3.800 -20C-1 -25.500 -7.500 -25 -10.500 -21.500C-6 -17.500 -.5 -17 3.800 -20Z"
          fill="#5ea845"
        />
      )}
    </>
  );
}

function CatBody() {
  return (
    <>
      <path
        d="M-9 -12C-22 -10 -24 -22 -21 -30"
        fill="none"
        stroke="#d9924a"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M-6 -14V-4M6 -14V-4" stroke="#f0b368" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="-7.500" cy="-2.500" rx="6" ry="3" fill="#f0b368" />
      <ellipse cx="7.500" cy="-2.500" rx="6" ry="3" fill="#f0b368" />
      <ellipse cy="-23" rx="13" ry="13.500" fill="#f0b368" />
      <ellipse cy="-20" rx="7.500" ry="8.500" fill="#fdf0d8" />
    </>
  );
}

/** They hang half down: the cat has seen this before. */
function HalfLids() {
  return (
    <g className="table-lids cat-features">
      <path d="M-12.500 -6H-4.500V-2.300H-12.500ZM4.500 -6H12.500V-2.300H4.500Z" fill="#f0b368" />
      <path
        d="M-12 -2.300H-5M5 -2.300H12"
        stroke="#33201c"
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </g>
  );
}
