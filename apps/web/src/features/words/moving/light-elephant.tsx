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
        <Duck />
      </g>
      <path
        d="M60 -30q8 -3.500 16 0M63 -21q8 -3.500 16 0M60 -12q8 -3.500 16 0"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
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

function Duck() {
  return (
    <g className="light-duck">
      <path
        d="M-34 4C-20 10 -6 2 0 -8C-8 -18 -4 -36 12 -36C27 -36 34 -24 30 -13C28 -6 32 0 32 8C32 22 18 28 2 28C-18 28 -32 20 -34 4Z"
        fill="#ffd83d"
      />
      <path
        d="M30 -13C28 -6 32 0 32 8C32 22 18 28 2 28C-18 28 -32 20 -34 4C-26 22 18 22 22 2C22 -6 26 -10 30 -13Z"
        fill="#e0c42c"
      />
      <path d="M-18 6C-8 4 4 4 12 8C8 18 -10 20 -18 6Z" fill="#c9ab1e" />
      <path d="M29 -26L45 -21C45 -17 38 -15 30 -16Z" fill="#e0944a" className="light-beak" />
      <g className="light-beak-open">
        <path d="M28 -27C35 -31 42 -30 46 -28C43 -24 37 -21 29 -20Z" fill="#e0944a" />
        <path d="M29 -20C35 -18 40 -15 42 -11C36 -10 31 -12 28 -15Z" fill="#cf8038" />
      </g>
      <g className="light-cheek">
        <circle cx="23" cy="-15" r="10" fill="#ffe873" />
      </g>
      <g className="light-eye">
        <circle cx="17" cy="-24" r="4" fill="#33201c" />
        <circle cx="18.5" cy="-25.5" r="1.3" fill="#ffffff" />
      </g>
    </g>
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
