import { Elephant } from "./elephant.tsx";

/** It floats up beside a feather, and just as slowly. Then a flower carries it. */
export function LightElephant() {
  return (
    <>
      <g className="light-shadow">
        <ellipse cx="110" cy="-5" rx="38" ry="3" className="moving-shadow" />
      </g>
      <Flower />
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

function Flower() {
  return (
    <g className="light-flower">
      <g transform="translate(-58 2.500) scale(1.5)">
        <ellipse cx="116" cy="-5" rx="12" ry="2.4" className="moving-shadow" />
        <path d="M116 -5V-20" stroke="#7d9c40" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M116 -9q9 -8 13 -2q-5 6 -13 4" fill="#a6bf5f" />
        {[-90, -45, 0, 45, 90].map((turn) => (
          <ellipse
            key={turn}
            cx="116"
            cy="-25"
            rx="4"
            ry="6.5"
            fill="#f4ab95"
            transform={`rotate(${turn} 116 -20)`}
          />
        ))}
        <circle cx="116" cy="-20" r="4.4" fill="#ffd83d" />
      </g>
    </g>
  );
}
