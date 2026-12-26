import { Ant } from "./ant.tsx";
import { Elephant } from "./elephant.tsx";

/** It grows until it fills its row, and then until the row is too small. An ant looks up at it. */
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
        <g transform="translate(148 -4) scale(-1.05 1.05)">
          <Ant />
        </g>
      </g>
    </>
  );
}
