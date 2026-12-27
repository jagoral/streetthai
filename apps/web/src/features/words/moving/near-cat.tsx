import { StandingCat } from "./standing-cat.tsx";
import { TwoDistances } from "./two-distances.tsx";

/** A short arrow lies between the cat and the box near it. Then one step is enough, and the cat can touch it. */
export function NearCat() {
  return (
    <TwoDistances>
      <path
        d="M47 -14H72M53 -20L47 -14L53 -8M66 -20L72 -14L66 -8"
        fill="none"
        stroke="#d6453d"
        strokeWidth="4.500"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="near-way"
      />
      <g className="place-cat">
        <g transform="scale(.85)">
          <StandingCat />
        </g>
      </g>
    </TwoDistances>
  );
}
