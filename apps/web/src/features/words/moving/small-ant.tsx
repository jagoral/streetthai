import { Ant } from "./ant.tsx";

/** An ant as high as an apple gets small, and then smaller still. The apple keeps its size. */
export function SmallAnt() {
  return (
    <>
      <ellipse cx="124" cy="-5" rx="27" ry="3.4" className="moving-shadow" />
      <path
        d="M124 -53C112 -61 95 -53 96 -33C97 -16 108 -4 118 -5C122 -5.500 126 -5.500 130 -5C140 -4 151 -16 152 -33C153 -53 136 -61 124 -53Z"
        fill="#e2583e"
      />
      <path
        d="M139 -56C148 -53 152.500 -45 152 -33C151 -16 140 -4 130 -5C126 -5.500 124 -5.500 122 -5.200C139 -12 148 -32 139 -56Z"
        fill="#c4452e"
      />
      <path
        d="M124 -53Q123 -62 127 -68"
        fill="none"
        stroke="#7a4b32"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M127 -61Q133 -71 144 -68Q139 -58 127 -61Z" fill="#7d9c40" />
      <path
        d="M104 -42Q106 -48 111 -49"
        fill="none"
        stroke="#f3a08f"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <g className="small-size">
        <Ant />
      </g>
    </>
  );
}
