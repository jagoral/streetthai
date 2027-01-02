import styles from "./bag-on-desk.css?inline";
import type { BagPose } from "./bag.ts";
import { inEvening, MangoBag } from "./mango-bag.tsx";

export interface BagOnDeskProps {
  pose: BagPose;
  /** Where the bag stands on this page before anything acts. */
  opensAt: "yours" | "hers";
}

/** The bag of mango on Ploy's desk, in the coordinates of that picture. She is heard and never seen. */
export function BagOnDesk({ pose: { spot, moving, moves }, opensAt }: BagOnDeskProps) {
  const isEaten = opensAt === "hers" && spot === "eaten";
  const at = opensAt === "hers" ? "hers" : spot === "eaten" ? "yours" : spot;
  return (
    <>
      <style href="bag-on-desk" precedence="acts">
        {styles}
      </style>
      <svg
        aria-hidden="true"
        data-slot="bag-on-desk"
        data-at={isEaten ? "eaten" : at}
        data-moves={moving}
        viewBox="0 0 164 112"
        className="absolute inset-0 size-full"
      >
        {isEaten ? (
          <g className="desk-plate-place">
            <g className="desk-plate">
              <HalfMangoOnPlate />
            </g>
          </g>
        ) : (
          <g className="desk-bag">
            <g key={moves} className="desk-bag-way">
              <g className="desk-bag-acts">
                <g transform="scale(.43)">
                  <MangoBag />
                </g>
              </g>
            </g>
          </g>
        )}
      </svg>
    </>
  );
}

function HalfMangoOnPlate() {
  return (
    <>
      <g transform="translate(0 -2.600) scale(.8)">
        <path
          d="M8 -33C17 -32 20 -22 15 -13C10 -5 -2 -3 -11 -6C-15 -7.500 -18 -10 -17 -13C-12 -14 -13 -22 -8 -27C-4 -32 2 -34 8 -33Z"
          fill="#ee8f2a"
          style={skinOfHalf}
        />
        <path
          transform="translate(2.300 -5.200) scale(.8)"
          d="M8 -33C17 -32 20 -22 15 -13C10 -5 -2 -3 -11 -6C-15 -7.500 -18 -10 -17 -13C-12 -14 -13 -22 -8 -27C-4 -32 2 -34 8 -33Z"
          fill="#ffdf7e"
          style={flesh}
        />
        <path
          d="M6.500 -26C11 -25 11.500 -20 8.500 -16C5.500 -12.500 0 -11.500 -4.500 -13C-7 -14 -6 -16 -4 -18.500C-1.500 -22 2 -27 6.500 -26Z"
          fill="#e9c690"
        />
        <path d="M8 -33L9 -38" stroke="#8c5a4e" strokeWidth="2.400" strokeLinecap="round" />
        <path d="M8 -36.500C3 -42 -4 -41 -7 -38C-3 -33.500 4 -32.500 8 -36.500Z" fill="#6b8a3e" />
      </g>
      <rect x="-8" y="-2.500" width="16" height="2.500" rx="1" fill="#a9b8cd" />
      <path d="M-19 -7.500H19Q18 -1.500 11 -1.500H-11Q-18 -1.500 -19 -7.500Z" fill="#ffffff" />
      <path d="M9 -7.500H19Q18 -1.500 11 -1.500H4Q9 -4 9 -7.500Z" fill="#ccd6e6" />
    </>
  );
}

const skinOfHalf = inEvening("#ee8f2a", "#eda257");
const flesh = inEvening("#ffdf7e", "#fff0bd");
