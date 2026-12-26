import { Elephant } from "./elephant.tsx";

const ant = "#6b3a33";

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
        <g transform="translate(116 -5) scale(-1.5 1.5)">
          <ellipse cx="0" cy="0" rx="14" ry="1.6" className="moving-shadow" />
          {[-3, 0, 3].map((x) => (
            <g key={x} transform={`translate(${x} -6)`}>
              <path
                d={`M0 0L${x * 1.3} 6`}
                stroke={ant}
                strokeWidth="1.3"
                strokeLinecap="round"
                className="small-leg"
              />
            </g>
          ))}
          <ellipse cx="-8" cy="-8" rx="5.5" ry="4.2" fill={ant} />
          <ellipse cx="0" cy="-7.500" rx="3.5" ry="3" fill="#854b40" />
          <g className="small-look">
            <circle cx="8" cy="-10" r="4.2" fill={ant} />
            <path
              d="M9 -13.500q1 -5 5 -5M11 -12.500q3 -3 6 -2"
              fill="none"
              stroke={ant}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <g className="small-eye">
              <circle cx="9.5" cy="-10.5" r="1.5" fill="#ffffff" />
              <circle cx="10" cy="-10.3" r=".8" fill="#1d2430" />
            </g>
          </g>
        </g>
      </g>
    </>
  );
}
