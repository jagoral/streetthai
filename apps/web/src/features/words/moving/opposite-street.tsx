import { Box } from "./box.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat stands on one side of a street and the box on the other. An arrow both ways joins them. Then the box hops. */
export function OppositeStreet() {
  return (
    <>
      <rect x="-20" y="-52" width="206" height="52" fill="var(--pavement)" />
      <path d="M66 -52H100L128 0H38Z" fill="var(--road)" />
      <path d="M66 -52L38 0M100 -52L128 0" stroke="#fffdf6" strokeWidth="2.500" />
      <path d="M83 -50V-44M83 -38V-29M83 -21V-8" stroke="#fffdf6" strokeWidth="3" />
      <House x={6} wall="var(--house-left)" roof="#d9705c" />
      <House x={160} wall="var(--house-right)" roof="#7f9f68" />
      <g transform="translate(29 -7)" className="opposite-cat">
        <StandingCat />
      </g>
      <g className="opposite-box">
        <g transform="translate(139 -7)">
          <Box />
        </g>
      </g>
      <g className="opposite-way">
        <path
          d="M52 -62Q92 -92 134 -48"
          fill="none"
          stroke="#d6453d"
          strokeWidth="5"
          strokeLinecap="round"
          pathLength="1"
          className="opposite-line"
        />
        <path
          d="M134 -60L135 -47L122 -50M53 -74L51 -61L64 -61"
          fill="none"
          stroke="#d6453d"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="opposite-heads"
        />
      </g>
    </>
  );
}

interface HouseProps {
  x: number;
  wall: string;
  roof: string;
}

function House({ x, wall, roof }: HouseProps) {
  return (
    <g transform={`translate(${x} -48)`}>
      <rect x="-24" y="-20" width="48" height="24" fill={wall} />
      <path d="M-29 -19L0 -37L29 -19Z" fill={roof} />
    </g>
  );
}
