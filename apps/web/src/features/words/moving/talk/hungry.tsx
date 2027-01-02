import { again, type Acts } from "../hobbies/acting.ts";
import { BearHead, Eyes } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";
import { Bowl } from "./bowl.tsx";

/** A bear sits before an empty plate with spoon and fork, and thinks of rice. Then it bites into the table. */
export function Hungry() {
  return (
    <>
      <ellipse cx="72" cy="-1.500" rx="60" ry="3" className="moving-shadow" />
      <Part is="body" at={[60, -18]}>
        <path d="M-20 -4C-22 -26 -12 -32 0 -32S22 -26 20 -4Z" fill="#a06a48" />
        <Part is="belly" at={[0, -14]}>
          <ellipse rx="12.500" ry="12" fill="#efd3b3" />
        </Part>
        <Part is="head" at={[0, -36]}>
          <g transform="translate(-3 -4) scale(1.02)">
            <BearHead
              eyes={
                <Part is="eyes">
                  <Eyes at={[2.5, -3]} and={[15, -3]} />
                </Part>
              }
            />
            <path d="M5.300 6.900H15.700V10.800H5.300Z" fill="#efd3b3" />
            <path
              d="M6.500 10.500Q10.500 6.500 14.500 10.500"
              fill="none"
              stroke="#33201c"
              strokeWidth="1.600"
              strokeLinecap="round"
            />
            <Part is="mouth" at={[10.5, 9.5]}>
              <ellipse rx="7" ry="5.500" fill="#33201c" />
              <ellipse cy="3" rx="4" ry="2.200" fill="#d9705c" />
            </Part>
          </g>
        </Part>
      </Part>
      <Part is="table">
        <path d="M12 -24H132V-18H12Z" fill="#c98a52" />
        <path d="M12 -18H132V-15.500H12Z" fill="#a86d3b" />
      </Part>
      <Part is="bitten">
        <path
          d="M12 -24H93Q88 -22.500 92 -20.500Q87 -18 92 -15.500H12ZM132 -24H118Q123 -22 119 -20Q124 -18 119 -15.500H132Z"
          fill="#c98a52"
        />
        <path
          d="M12 -18H89.500Q90 -16 92 -15.500H12ZM132 -18H121.500Q121.500 -16 119 -15.500H132Z"
          fill="#a86d3b"
        />
      </Part>
      <path
        d="M22 -15.500V-2M122 -15.500V-2"
        stroke="#a86d3b"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <ellipse cx="60" cy="-25" rx="19" ry="3.400" fill="#9fb2cc" />
      <ellipse cx="60" cy="-25.900" rx="18" ry="2.800" fill="#ffffff" />
      <ellipse cx="60" cy="-25.900" rx="11" ry="1.500" fill="#c9d6e8" />
      <Part is="left" at={[36, -25]}>
        <path d="M0 -3V-22" stroke="#8c9cb4" strokeWidth="3" strokeLinecap="round" />
        <ellipse cy="-27" rx="5" ry="7" fill="#a9b7cb" />
        <path d="M8 -11L1 -6" stroke="#8d5c3e" strokeWidth="9" strokeLinecap="round" />
        <circle cy="-5" r="6.200" fill="#8d5c3e" />
      </Part>
      <Part is="right" at={[84, -25]}>
        <path d="M0 -3V-23" stroke="#8c9cb4" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M-4.500 -33V-26Q-4.500 -22 0 -22T4.500 -26V-33M0 -33V-23"
          fill="none"
          stroke="#8c9cb4"
          strokeWidth="2.400"
          strokeLinecap="round"
        />
        <path d="M-8 -11L-1 -6" stroke="#8d5c3e" strokeWidth="9" strokeLinecap="round" />
        <circle cy="-5" r="6.200" fill="#8d5c3e" />
      </Part>
      <Part is="thought" at={[90, -58]}>
        <circle cx="8" cy="-11" r="2.400" fill="#b9c9de" />
        <circle cx="15" cy="-6" r="3.400" fill="#b9c9de" />
        <path
          d="M22 12C12 9 12 -4 20 -6C19 -19 34 -25 41 -18C50 -25 65 -19 63 -7C72 -3 70 11 61 12C56 20 43 20 39 15C34 20 24 18 22 12Z"
          fill="#b9c9de"
        />
        <g transform="translate(41 11) scale(1.05)">
          <path d="M-13 -8C-13 -17 -5 -21 0 -18C6 -21 13 -16 13 -8Z" fill="#ffffff" />
          <circle cx="-3" cy="-14" r="3.800" fill="#ffdc70" />
          <path
            d="M3 -12L9 -14M4 -16L9 -18"
            stroke="#6ea63c"
            strokeWidth="2.400"
            strokeLinecap="round"
          />
          <Bowl />
        </g>
      </Part>
    </>
  );
}

const taps = again(2, 420, [
  [160, { y: -5 }],
  [260, { y: 0 }, "in"],
  [420, {}],
]);

export const hungryActs: Acts = {
  belly: {
    1: again(8, 110, [
      [55, { x: 1.3, sx: 1.05 }],
      [110, { x: -1.3, sx: 0.97 }],
    ]).concat([[960, { x: 0, sx: 1 }]]),
  },
  body: {
    2: [
      [260, {}],
      [520, { r: 5, x: 8 }],
      [700, { r: 6, x: 9 }, "in"],
      [820, { r: 5, x: 8 }],
      [1160, { r: 0, x: 0, y: 0 }],
    ],
  },
  head: {
    1: [
      [320, { r: 10, y: 2 }],
      [700, { r: 10, y: 2 }],
      [1100, { r: -6, y: 0 }],
    ],
    2: [
      [260, { r: 0 }],
      [520, { r: -14, x: 8 }],
      [700, { r: 34, x: 19, y: 15 }, "in"],
      [820, { r: 4, x: 10, y: 4 }],
      [1160, { r: 0, x: 0, y: 0 }],
      ...again(
        3,
        260,
        [
          [130, { y: 1.8 }],
          [260, { y: 0 }],
        ],
        1160,
      ),
    ],
  },
  eyes: {
    1: [
      [320, { y: 1.5 }],
      [700, {}],
      [1100, { y: -0.5, x: 0.8 }],
    ],
    2: [[300, { x: 0, y: 0 }]],
  },
  mouth: {
    0: { o: 0 },
    2: [
      [300, {}],
      [301, { o: 1 }],
      [720, {}],
      [721, { o: 0 }],
    ],
  },
  left: { 1: taps },
  right: {
    1: taps,
    2: [
      [260, {}],
      [480, { r: 24, x: -24 }],
      [820, {}],
      [1160, { r: 0, x: 0 }],
    ],
  },
  thought: {
    0: { o: 0, sx: 0.3, sy: 0.3 },
    1: [
      [600, {}],
      [601, { o: 1 }],
      [980, { sx: 1, sy: 1 }, "over"],
    ],
    2: [
      [240, { o: 0, sx: 0.6, sy: 0.6 }],
      [1200, {}],
      [1260, { o: 1 }],
      [1500, { sx: 1, sy: 1 }, "over"],
    ],
  },
  table: {
    2: [
      [699, {}],
      [700, { o: 0 }, "hold"],
    ],
  },
  bitten: {
    0: { o: 0 },
    2: [
      [699, {}],
      [700, { o: 1 }, "hold"],
    ],
  },
};
