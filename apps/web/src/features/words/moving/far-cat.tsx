import { StandingCat } from "./standing-cat.tsx";
import { TwoDistances } from "./two-distances.tsx";

/** A long arrow grows from the cat to the box far off. Then the cat walks and walks, and the box is still far. */
export function FarCat() {
  return (
    <TwoDistances>
      <g className="far-way">
        <path
          d="M50 -34L128 -50"
          stroke="#d6453d"
          strokeWidth="5"
          strokeLinecap="round"
          pathLength="1"
          className="far-line"
        />
        <path
          d="M57 -42L49 -34L59 -28M119 -55L129 -50L122 -42"
          fill="none"
          stroke="#d6453d"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="far-heads"
        />
      </g>
      <g className="far-cat">
        <g className="far-walk">
          <StandingCat>
            <ellipse rx="19" ry="15" fill="#f0b368" className="far-back" />
          </StandingCat>
          <ellipse cy="-21" rx="12" ry="12" fill="#f0b368" className="far-back" />
          <path
            d="M-24 -62q-5 7 0 8.500q5 -1.500 0 -8.500M25 -66q-5 7 0 8.500q5 -1.500 0 -8.500M31 -48q-4 6 0 7q4 -1 0 -7"
            fill="#6fb1e0"
            className="far-sweat"
          />
        </g>
      </g>
    </TwoDistances>
  );
}
