import { FallingLeaf } from "./falling-leaf.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** A thin cat stands on shaky legs. One leaf on its head is enough to tip it over. Then it tries to get up, and cannot. */
export function WeakCat() {
  return (
    <>
      <ellipse cx="88" cy="-1" rx="26" ry="3" className="moving-shadow weak-shadow" />
      <g className="weak-cat">
        <g transform="translate(83 -1) scale(.7 .95)">
          <StandingCat>
            <path
              d="M-13.500 -6.500L-5.500 -10M5.500 -10L13.500 -6.500"
              stroke="#8a5526"
              strokeWidth="2"
              strokeLinecap="round"
              className="weak-brows"
            />
            <g transform="translate(0 -16) scale(1.5 1.100)">
              <FallingLeaf />
            </g>
          </StandingCat>
        </g>
      </g>
    </>
  );
}
