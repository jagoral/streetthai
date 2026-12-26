import { Ant } from "./ant.tsx";
import { Elephant } from "./elephant.tsx";

/** It grows, and then it grows until it fills its row, with an ant beside it that has to look up. */
export function BigElephant() {
  return (
    <>
      <g className="big-size">
        <g transform="translate(-13 -141)">
          <ellipse cx="86" cy="141" rx="66" ry="4" className="moving-shadow" />
          <Elephant />
        </g>
      </g>
      <g className="big-ant">
        <g transform="translate(153 -4) scale(-.95 .95)">
          <Ant />
        </g>
      </g>
    </>
  );
}
