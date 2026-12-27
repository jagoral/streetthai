import { CatFace } from "./cat-face.tsx";

/** The cat lies on its cushion, on the line 0. */
export function LyingCat() {
  return (
    <>
      <ellipse cx="0" cy="0" rx="62" ry="3.5" className="moving-shadow" />
      <rect x="-58" y="-16" width="116" height="16" rx="8" fill="#6b8bb5" />
      <path d="M-50 -11H50" stroke="#8ea9cc" strokeWidth="2" strokeLinecap="round" />
      <g className="lying-body">
        <path d="M-34 -14C-34 -38 -8 -45 14 -43C38 -41 50 -29 50 -14Z" fill="#f0b368" />
        <path
          d="M12 -43C13 -38 12 -34 10 -31M24 -41C25 -36 24 -32 22 -29M35 -36C36 -32 35 -28 33 -25"
          fill="none"
          stroke="#d9924a"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M48 -18C58 -12 42 -10 18 -12"
        fill="none"
        stroke="#d9924a"
        strokeWidth="7"
        strokeLinecap="round"
        className="lying-tail"
      />
      <g className="lying-head">
        <g transform="translate(-28 -26)">
          <CatFace />
        </g>
      </g>
      <ellipse cx="-39" cy="-12.500" rx="7" ry="4.500" fill="#f0b368" />
      <ellipse cx="-14" cy="-12.500" rx="7" ry="4.500" fill="#f0b368" />
    </>
  );
}
