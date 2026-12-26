import { Ant } from "./ant.tsx";
import { Elephant } from "./elephant.tsx";

/** It shrinks until an ant has to look down at it. */
export function SmallElephant() {
  return (
    <>
      <g className="small-size">
        <ellipse cx="83" cy="-5" rx="44" ry="4" className="moving-shadow" />
        <g transform="translate(0 -146)">
          <Elephant />
        </g>
      </g>
      <g className="small-ant">
        <g transform="translate(121 -5) scale(-1.5 1.5)">
          <Ant />
        </g>
      </g>
    </>
  );
}
