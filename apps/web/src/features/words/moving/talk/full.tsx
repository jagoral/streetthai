import { again, type Acts } from "../hobbies/acting.ts";
import { BearHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";
import { Bowl } from "./bowl.tsx";

const bowls = [0, 1, 2, 3, 4, 5] as const;

/** The bear has emptied a tower of bowls, and its belly grows. Then the last button of its vest gives up. */
export function Full() {
  return (
    <>
      <ellipse cx="62" cy="-1.500" rx="46" ry="3.400" className="moving-shadow" />
      <ellipse cx="136" cy="-1.500" rx="18" ry="2.600" className="moving-shadow" />
      <Part is="head" at={[62, -50]}>
        <g transform="translate(-3 -12)">
          <BearHead
            eyes={
              <path
                d="M-1 -3Q2.500 -7 6 -3M11.500 -3Q15 -7 18.500 -3"
                fill="none"
                stroke="#33201c"
                strokeWidth="2.200"
                strokeLinecap="round"
              />
            }
          />
        </g>
      </Part>
      <Part is="belly" at={[62, -2]}>
        <path
          d="M0 -50C22 -50 35 -40 35 -24C35 -8 22 0 0 0S-35 -8 -35 -24C-35 -40 -22 -50 0 -50Z"
          fill="#a06a48"
        />
        <ellipse cy="-23" rx="25" ry="20" fill="#efd3b3" />
        <Part is="vest-left" at={[-34, -24]}>
          <path d="M0 0C0 -15 11 -25 26 -25.500C22 -12 24 4 32 14C18 22 2 16 0 0Z" fill="#3f6fae" />
        </Part>
        <Part is="vest-right" at={[34, -24]}>
          <path
            d="M0 0C0 -15 -11 -25 -26 -25.500C-22 -12 -24 4 -32 14C-18 22 -2 16 0 0Z"
            fill="#3f6fae"
          />
        </Part>
        <Part is="thread" at={[0, -13]}>
          <path d="M-5 0H5" stroke="#2f5f9c" strokeWidth="2" />
        </Part>
      </Part>
      <Part is="button" at={[62, -15]}>
        <circle r="4.200" fill="#ffdc70" />
        <circle r="2.200" fill="#c98a2e" />
      </Part>
      <ellipse cx="38" cy="-7" rx="11" ry="6.500" fill="#8d5c3e" />
      <ellipse cx="86" cy="-7" rx="11" ry="6.500" fill="#8d5c3e" />
      <Part is="pat-left" at={[30, -36]}>
        <path
          d="M0 0Q-4 10 10 12"
          fill="none"
          stroke="#8d5c3e"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </Part>
      <Part is="pat-right" at={[94, -36]}>
        <path
          d="M0 0Q4 10 -10 12"
          fill="none"
          stroke="#8d5c3e"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </Part>
      <Part is="tower" at={[136, -2]}>
        {bowls.map((place) => (
          <g key={place} transform={`translate(${place % 2 === 0 ? 0 : 1.5} ${place * -9})`}>
            <Bowl />
          </g>
        ))}
      </Part>
      <Part is="top" at={[136, -56]}>
        <Bowl />
        <path d="M-3 -11L7 -19" stroke="#8c9cb4" strokeWidth="2.600" strokeLinecap="round" />
        <ellipse transform="translate(10 -21.500) rotate(50)" rx="3.600" ry="5" fill="#a9b7cb" />
      </Part>
    </>
  );
}

export const fullActs: Acts = {
  belly: {
    0: { sx: 0.74, sy: 0.9 },
    1: [
      [240, { sx: 0.84, sy: 0.95 }, "over"],
      [420, { sx: 0.82, sy: 0.94 }],
      [680, { sx: 0.93, sy: 0.98 }, "over"],
      [860, { sx: 0.91, sy: 0.97 }],
      [1160, { sx: 1, sy: 1 }, "over"],
    ],
    2: [
      [380, { sx: 1.05, sy: 1.02 }],
      [460, { sx: 1.1, sy: 1 }, "out"],
      [640, { sx: 1.02 }],
      [820, { sx: 1.07 }],
      [1000, { sx: 1.05 }],
    ],
  },
  "vest-left": {
    2: [
      [400, {}],
      [520, { r: 24, x: -4, y: -8 }, "out"],
    ],
  },
  "vest-right": {
    2: [
      [400, {}],
      [520, { r: -24, x: 4, y: -8 }, "out"],
    ],
  },
  thread: {
    2: [
      [400, {}],
      [401, { o: 0 }],
    ],
  },
  button: {
    2: [
      [120, { x: 1 }],
      [200, { x: -1 }],
      [280, { x: 1 }],
      [400, { x: 0 }],
      [660, { x: 66, y: -46, r: 300 }, "linear"],
      [900, { x: 56, y: -66, r: 420 }, "out"],
      [1260, { x: 48, y: 9, r: 700 }, "in"],
    ],
  },
  head: {
    1: [
      [300, { r: -5 }],
      [1200, { r: -8 }],
    ],
    2: [
      [420, { r: -8 }],
      [620, { r: 4 }],
      [1200, { r: 4 }],
    ],
  },
  "pat-left": {
    0: { x: 7 },
    1: [
      [1160, { x: 0 }],
      ...again(
        2,
        300,
        [
          [150, { y: -3 }],
          [300, { y: 0 }, "in"],
        ],
        1160,
      ),
    ],
  },
  "pat-right": {
    0: { x: -7 },
    1: [
      [1160, { x: 0 }],
      ...again(
        2,
        300,
        [
          [150, { y: -3 }],
          [300, { y: 0 }, "in"],
        ],
        1160,
      ),
    ],
  },
  top: {
    2: [
      [660, {}],
      [800, { r: 12, x: 2 }],
      [960, { r: -9 }],
      [1120, { r: 5 }],
      [1280, { r: 0, x: 0 }],
    ],
  },
};
