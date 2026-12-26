import { Duck } from "./duck.tsx";
import { Elephant } from "./elephant.tsx";

/** A small duck breathes out, and the elephant floats up like the feather. Then a flower carries it. */
export function LightElephant() {
  return (
    <>
      <ellipse cx="32" cy="-5" rx="22" ry="3" className="moving-shadow" />
      <g className="light-shadow">
        <ellipse cx="110" cy="-5" rx="38" ry="3" className="moving-shadow" />
      </g>
      <Flower />
      <g transform="translate(32 -18) scale(.46)">
        <g className="light-duck">
          <Duck>
            <g className="light-beak-open">
              <path d="M28 -27C35 -31 42 -30 46 -28C43 -24 37 -21 29 -20Z" fill="#e0944a" />
              <path d="M29 -20C35 -18 40 -15 42 -11C36 -10 31 -12 28 -15Z" fill="#cf8038" />
            </g>
            <g className="light-cheek">
              <circle cx="23" cy="-15" r="10" fill="#ffe873" />
            </g>
          </Duck>
        </g>
      </g>
      <path
        d="M60 -30q8 -3.500 16 0M63 -21q8 -3.500 16 0M60 -12q8 -3.500 16 0"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        stroke="#93a5c4"
        className="light-air"
      />
      <g className="light-elephant">
        <g className="light-sway">
          <g transform="translate(115 -5) scale(.54) translate(-83 -141)">
            <Elephant />
          </g>
        </g>
      </g>
      <g className="light-feather">
        <g className="light-swing">
          <path
            d="M-10 4C-12 -1 -6 -6 0 -7L1 -4L4 -8C9 -9 14 -8 17 -4C16 0 12 2 8 3L6 0L5 4C0 6 -6 7 -10 4Z"
            fill="#e9eff8"
            stroke="#9fb0ca"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path
            d="M-18 8C-10 2 0 -2 12 -4"
            fill="none"
            stroke="#7f91ad"
            strokeWidth="1.4"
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
  );
}
