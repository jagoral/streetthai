import { StandingCat } from "./standing-cat.tsx";

/** The cat points at a spot on the ground, and a map pin lands there. Then it hops onto the spot itself. */
export function HereCat() {
  return (
    <>
      <rect x="-20" y="-20" width="206" height="20" fill="var(--ground)" />
      <path d="M-20 -20H186" stroke="var(--ground-edge)" strokeWidth="2" />
      <ellipse cx="104" cy="-9" rx="22" ry="6.500" fill="#fffdf6" />
      <ellipse cx="104" cy="-9" rx="14" ry="4" fill="#d6453d" />
      <ellipse cx="104" cy="-9" rx="6.500" ry="2" fill="#fffdf6" />
      <ellipse cx="104" cy="-9" rx="22" ry="6.500" className="here-ring" />
      <g className="here-cat">
        <g transform="translate(58 -8) scale(.8)">
          <StandingCat />
        </g>
      </g>
      <g className="here-pin">
        <path
          d="M104 -9C100 -22 89 -28 89 -40A15 15 0 0 1 119 -40C119 -28 108 -22 104 -9Z"
          fill="#d6453d"
        />
        <circle cx="104" cy="-40" r="6" fill="#fffdf6" />
      </g>
    </>
  );
}
