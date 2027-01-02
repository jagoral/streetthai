import styles from "./bag-on-desk.css?inline";
import type { BagPose } from "./bag.ts";
import { MangoBag } from "./mango-bag.tsx";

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
          <g transform="translate(114 100)">
            <g className="desk-plate">
              <HalfMangoOnPlate />
            </g>
          </g>
        ) : (
          <g className="desk-bag">
            <g key={moves} className="desk-bag-way">
              <ellipse cx="3" cy="-.5" rx="12" ry="2.600" className="desk-bag-shadow" />
              <g className="desk-bag-acts">
                <g transform="scale(.46)">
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
      <ellipse cx="2" cy="-.5" rx="18" ry="3.400" className="desk-bag-shadow" />
      <ellipse cy="-2" rx="16" ry="4" fill="#ccd8e6" />
      <ellipse cy="-3" rx="16" ry="4" fill="#ffffff" />
      <ellipse cy="-3" rx="11.500" ry="2.500" fill="#eef1f8" />
      <path
        d="M-9 -3.500C-12 -9 -9 -17 -2 -19C-1 -16 2 -16 2.500 -13.500C5 -13.500 6 -11 5 -9C8 -8 9 -5.500 7.500 -3.500C3 -1.800 -5 -1.800 -9 -3.500Z"
        fill="#ffb938"
      />
      <path
        d="M-2 -19C-1 -16 2 -16 2.500 -13.500C5 -13.500 6 -11 5 -9C8 -8 9 -5.500 7.500 -3.500C5.500 -5 4 -5 3 -7.500C1 -8 .5 -10 .5 -11.500C-2 -12 -3.500 -15 -2 -19Z"
        fill="#ffe9a3"
      />
      <path
        d="M-9 -3.500C-5 -1.800 3 -1.800 7.500 -3.500C6 -4.600 0 -3.800 -4 -4.500C-7 -5 -9 -6.500 -10.200 -8C-10.300 -6 -9.800 -4.800 -9 -3.500Z"
        fill="#ee8f2a"
      />
    </>
  );
}
