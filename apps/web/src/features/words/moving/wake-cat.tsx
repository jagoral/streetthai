import { LyingCat } from "./lying-cat.tsx";

/** The same cat sleeps until the alarm clock rings. Its head shoots up, and then it sits up. */
export function WakeCat() {
  return (
    <>
      <g transform="translate(62 -4)">
        <LyingCat />
      </g>
      <g
        fill="none"
        stroke="#6b8bb5"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="wake-z"
      >
        <path d="M66 -55H74L66 -46H74" />
        <path d="M79 -67H89L79 -56H89" />
      </g>
      <g transform="translate(-5 0)">
        <ellipse cx="144" cy="-4" rx="15" ry="2.500" className="moving-shadow" />
        <g className="wake-clock">
          <path
            d="M135 -8L131 -4M153 -8L157 -4"
            stroke="#506e98"
            strokeWidth="3.500"
            strokeLinecap="round"
          />
          <circle cx="134" cy="-34" r="6" fill="#ffd83d" />
          <circle cx="154" cy="-34" r="6" fill="#ffd83d" />
          <circle cx="144" cy="-20" r="16" fill="#e2583e" />
          <circle cx="144" cy="-20" r="12" fill="#ffffff" />
          <path
            d="M144 -20V-28M144 -20L149 -17"
            stroke="#33201c"
            strokeWidth="2.200"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M123 -40C119 -34 119 -28 121 -22M165 -40C169 -34 169 -28 167 -22M137 -48C141 -50 147 -50 151 -48"
          fill="none"
          stroke="#f4c23c"
          strokeWidth="3"
          strokeLinecap="round"
          className="wake-ring"
        />
      </g>
    </>
  );
}
