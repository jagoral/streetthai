/** It stands on the line 0 and looks at whoever looks at it. */
export function ElephantFromFront() {
  return (
    <>
      <ellipse cx="0" cy="0" rx="25" ry="3" className="moving-shadow" />
      <rect x="-20" y="-20" width="14" height="20" rx="4" fill="#76869f" className="elephant-leg" />
      <rect x="6" y="-20" width="14" height="20" rx="4" fill="#76869f" className="elephant-leg" />
      <path
        d="M-22 -30C-22 -50 -12 -56 0 -56S22 -50 22 -30C22 -16 14 -12 0 -12S-22 -16 -22 -30Z"
        fill="#93a2b8"
      />
      <g className="elephant-face">
        <g className="elephant-ear-left">
          <path d="M-12 -58C-26 -68 -42 -58 -40 -42C-39 -30 -26 -26 -13 -34Z" fill="#76869f" />
          <path d="M-15 -53C-25 -59 -35 -53 -34 -43C-33 -35 -25 -32 -15 -38Z" fill="#d8a7a2" />
        </g>
        <g className="elephant-ear-right">
          <path d="M12 -58C26 -68 42 -58 40 -42C39 -30 26 -26 13 -34Z" fill="#76869f" />
          <path d="M15 -53C25 -59 35 -53 34 -43C33 -35 25 -32 15 -38Z" fill="#d8a7a2" />
        </g>
        <path
          d="M-17 -48C-17 -60 -10 -66 0 -66S17 -60 17 -48C17 -38 10 -32 0 -32S-17 -38 -17 -48Z"
          fill="#a3b0c4"
        />
        <path
          d="M0 -38C0 -26 -2 -18 1 -12C4 -6 13 -7 13 -14"
          fill="none"
          stroke="#8796ae"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M0 -40C0 -26 -2 -18 1 -12C4 -6 13 -7 13 -14"
          fill="none"
          stroke="#a3b0c4"
          strokeWidth="10.4"
          strokeLinecap="round"
        />
        <path
          d="M-3 -29H3M-3.500 -23H2.500M-3 -17H2.500"
          stroke="#8796ae"
          strokeWidth="1.500"
          strokeLinecap="round"
        />
        <path
          d="M-8 -34C-12 -31 -13 -26 -11 -22C-8 -24 -7 -28 -7 -32ZM8 -34C12 -31 13 -26 11 -22C8 -24 7 -28 7 -32Z"
          fill="#fff6e0"
        />
        <g className="elephant-eyes">
          <circle cx="-9" cy="-47" r="2.600" fill="#33201c" />
          <circle cx="9" cy="-47" r="2.600" fill="#33201c" />
          <circle cx="-8.200" cy="-47.800" r=".8" fill="#ffffff" />
          <circle cx="9.800" cy="-47.800" r=".8" fill="#ffffff" />
        </g>
      </g>
    </>
  );
}
