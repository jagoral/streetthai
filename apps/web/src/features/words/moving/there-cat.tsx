import { StandingCat } from "./standing-cat.tsx";

/** The cat points at a spot far away on a hill, and a map pin lands there. Then the cat stands there, very small. */
export function ThereCat() {
  return (
    <>
      <path
        d="M-20 -20C20 -26 70 -28 104 -40C130 -50 160 -48 186 -38V0H-20Z"
        fill="var(--ground)"
      />
      <path
        d="M-20 -20C20 -26 70 -28 104 -40C130 -50 160 -48 186 -38"
        fill="none"
        stroke="var(--ground-edge)"
        strokeWidth="2"
      />
      <path d="M10 0C52 -14 96 -22 138 -42L142 -41C118 -20 92 -9 62 0Z" fill="var(--sand)" />
      <ellipse cx="140" cy="-42" rx="10" ry="3" fill="#fffdf6" />
      <ellipse cx="140" cy="-42" rx="6" ry="1.800" fill="#d6453d" />
      <g className="there-far">
        <g transform="translate(140 -42) scale(.28)">
          <StandingCat />
        </g>
      </g>
      <g className="there-near">
        <g transform="translate(34 -5) scale(.9)">
          <g className="there-walk">
            <StandingCat>
              <ellipse rx="19" ry="15" fill="#f0b368" className="there-back" />
            </StandingCat>
            <ellipse cy="-21" rx="12" ry="12" fill="#f0b368" className="there-back" />
          </g>
        </g>
      </g>
      <g className="there-pin">
        <path
          d="M140 -42C138 -49 132.500 -52 132.500 -58A7.500 7.500 0 0 1 147.500 -58C147.500 -52 142 -49 140 -42Z"
          fill="#d6453d"
        />
        <circle cx="140" cy="-58" r="3" fill="#fffdf6" />
      </g>
    </>
  );
}
