import { StandingCat } from "./standing-cat.tsx";
import { TallHat } from "./tall-hat.tsx";

/** Two cats. The second one gets the blue hat of the first, so that both look the same. Then both wave at once. */
export function SameCats() {
  return (
    <>
      <ellipse cx="40" cy="-1" rx="24" ry="3" className="moving-shadow" />
      <ellipse cx="126" cy="-1" rx="24" ry="3" className="moving-shadow" />
      <g transform="translate(40 -1)">
        <StandingCat>
          <TallHat />
        </StandingCat>
      </g>
      <g transform="translate(126 -1)">
        <StandingCat>
          <g className="same-hat">
            <TallHat />
          </g>
        </StandingCat>
      </g>
      <path
        d="M73 -36H93M73 -25H93"
        stroke="#2d9d6a"
        strokeWidth="6"
        strokeLinecap="round"
        className="same-sign"
      />
    </>
  );
}
