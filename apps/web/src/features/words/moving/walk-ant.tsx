import { Ant } from "./ant.tsx";

const tufts = [-10, 24, 58, 92, 126, 160, 194, 228, 262, 296, 330] as const;
const stones = [7, 75, 143, 211, 279] as const;

/** Its legs walk while the ground passes under it. The second time it walks on, further. */
export function WalkAnt() {
  return (
    <>
      <rect x="-20" y="-16" width="206" height="16" fill="#cbdcc4" />
      <path d="M-20 -16H186" stroke="#9fb795" strokeWidth="2" />
      <g className="walk-ground">
        {tufts.map((x) => (
          <path
            key={x}
            d={`M${x} -16L${x - 3} -24M${x} -16V-27M${x} -16L${x + 3.5} -23`}
            stroke="#7f9d42"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        ))}
        {stones.map((x) => (
          <ellipse key={x} cx={x} cy="-7" rx="6" ry="2.6" fill="#9fb795" />
        ))}
      </g>
      <g className="walk-ant">
        <g transform="translate(80 -10) scale(3.3)">
          <Ant />
        </g>
      </g>
    </>
  );
}
