import { Elephant } from "./elephant.tsx";

/** It floats up beside a feather. Then a puff of wind is enough to carry both away. */
export function LightElephant() {
  return (
    <>
      <g className="light-shadow">
        <ellipse cx="110" cy="-5" rx="38" ry="3" className="moving-shadow" />
      </g>
      <path
        d="M2 -62H26Q36 -62 35 -69Q33 -75 27 -72M-4 -50H42M4 -38H24Q32 -38 31 -32Q29 -27 24 -30"
        fill="none"
        stroke="#93a5c4"
        strokeWidth="3"
        strokeLinecap="round"
        className="light-wind"
      />
      <g className="light-elephant">
        <g className="light-sway">
          <g transform="translate(112 -5) scale(.6) translate(-83 -141)">
            <Elephant />
          </g>
        </g>
      </g>
      <g className="light-feather">
        <g className="light-swing">
          <path
            d="M-15 6C-18 -1 -10 -9 -1 -11L1 -6L5 -12C13 -14 21 -12 26 -6C24 0 18 4 12 5L9 0L8 6C1 9 -8 10 -15 6Z"
            fill="#8fb3dc"
          />
          <path
            d="M-26 12C-15 3 0 -3 18 -6"
            fill="none"
            stroke="#4f75a3"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </g>
    </>
  );
}
