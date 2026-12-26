import { Duck } from "./duck.tsx";
import { Elephant } from "./elephant.tsx";

/** It grows until it fills its row. Then a duck walks along its feet, and has to look up. */
export function BigElephant() {
  return (
    <>
      <g className="big-size">
        <g transform="translate(-13 -141)">
          <ellipse cx="86" cy="141" rx="66" ry="4" className="moving-shadow" />
          <Elephant />
        </g>
      </g>
      <g className="big-duck">
        <g transform="translate(38 -3) scale(-.21 .21)">
          <ellipse cx="0" cy="0" rx="36" ry="7" className="moving-shadow" />
          <g className="big-duck-look">
            <g transform="translate(0 -28)">
              <Duck />
            </g>
          </g>
        </g>
      </g>
    </>
  );
}
