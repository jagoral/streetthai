import { StandingCat } from "./standing-cat.tsx";
import { TallHat } from "./tall-hat.tsx";

/** Two cats with the same hat. The second one gets a red cone instead, so that the two look different. */
export function DifferentCats() {
  return (
    <>
      <ellipse cx="40" cy="-1" rx="24" ry="3" className="moving-shadow" />
      <ellipse cx="126" cy="-1" rx="24" ry="3" className="moving-shadow" />
      <g className="different-first">
        <g transform="translate(40 -1)">
          <StandingCat>
            <TallHat />
          </StandingCat>
        </g>
      </g>
      <g className="different-second">
        <g transform="translate(126 -1)">
          <StandingCat>
            <g className="different-old">
              <TallHat />
            </g>
            <g className="different-new">
              <path d="M-15 -11L0 -36L15 -11Q0 -5 -15 -11Z" fill="#d9705c" />
              <path d="M-8 -22L8 -20M-12 -15L13 -13" stroke="#fdf0d8" strokeWidth="3.500" />
              <circle cy="-37" r="4" fill="#ffd257" />
            </g>
          </StandingCat>
        </g>
      </g>
      <path
        d="M73 -36H93M73 -25H93M76 -16L90 -45"
        stroke="#c05621"
        strokeWidth="6"
        strokeLinecap="round"
        className="different-sign"
      />
    </>
  );
}
