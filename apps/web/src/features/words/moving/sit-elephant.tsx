import { ElephantFromFront } from "./elephant-from-front.tsx";

/** It stands in front of an armchair and lowers itself into it. Then an ant takes a seat too. */
export function SitElephant() {
  return (
    <>
      <ellipse cx="66" cy="-2" rx="52" ry="4" className="moving-shadow" />
      <g className="sit-chair">
        <path d="M30 -20V-52C30 -66 40 -70 66 -70S102 -66 102 -52V-20Z" fill="#c25a45" />
        <rect x="26" y="-26" width="80" height="20" rx="6" fill="#d9705c" />
      </g>
      <g className="sit-elephant">
        <g transform="translate(66 -2)">
          <ElephantFromFront />
        </g>
      </g>
      <g className="sit-soles">
        <ellipse cx="54" cy="-13" rx="10" ry="11" fill="#76869f" />
        <ellipse cx="78" cy="-13" rx="10" ry="11" fill="#76869f" />
        <ellipse cx="54" cy="-13" rx="6.500" ry="7.500" fill="#d8a7a2" />
        <ellipse cx="78" cy="-13" rx="6.500" ry="7.500" fill="#d8a7a2" />
      </g>
      <g className="sit-chair">
        <rect x="16" y="-40" width="17" height="37" rx="8" fill="#e98a75" />
        <rect x="99" y="-40" width="17" height="37" rx="8" fill="#e98a75" />
      </g>
      <g transform="translate(142 -3)">
        <rect x="-11" y="-9" width="22" height="5" rx="2" fill="#6b8bb5" />
        <path d="M-7 -5V0M7 -5V0" stroke="#506e98" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="sit-ant">
        <g transform="translate(144 -12) scale(1.25)">
          <SittingAnt />
        </g>
      </g>
    </>
  );
}

/** It sits upright and looks to the left, with its legs over the edge. */
function SittingAnt() {
  return (
    <>
      <path
        d="M-2 -3L-8 -4L-9 4M0 -2L-5 -3L-6 4M-1 -11L-7 -8M-1 -10L-6 -6M2 -10L6 -5"
        fill="none"
        stroke="#6b3a33"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="1" cy="-4.500" rx="4.4" ry="5" fill="#6b3a33" />
      <ellipse cx="0" cy="-11" rx="3" ry="3.6" fill="#854b40" />
      <circle cx="-1" cy="-17.500" r="4.4" fill="#6b3a33" />
      <path
        d="M-2 -21q-1 -5 -5 -5M0 -21.500q0 -5 3 -6"
        fill="none"
        stroke="#6b3a33"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="-2.800" cy="-18" r="1.600" fill="#ffffff" />
      <circle cx="-3.300" cy="-17.800" r=".85" fill="#1d2430" />
    </>
  );
}
