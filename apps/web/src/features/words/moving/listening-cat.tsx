import { StandingCat } from "./standing-cat.tsx";

/** The cat beside the drum. It holds its ears shut and squints, without a smile, while the drum is loud. */
export function ListeningCat() {
  return (
    <g transform="translate(132 -1) scale(.9)" className="listening-cat">
      <StandingCat>
        <g className="listening-squint">
          <ellipse cy="9" rx="5.500" ry="2.800" fill="#fdf0d8" />
          <path
            d="M-13 -5L-6 -2L-13 1M13 -5L6 -2L13 1M-4 10.500Q0 6.500 4 10.500"
            fill="none"
            stroke="#33201c"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <g className="listening-paws">
          <path
            d="M-27 6L-20 -8M27 6L20 -8"
            stroke="#d9924a"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </g>
      </StandingCat>
    </g>
  );
}
