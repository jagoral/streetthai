import { again, type Acts } from "../hobbies/acting.ts";
import { CatHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";
import { GladEyes } from "./glad-eyes.tsx";

/** A cat hugs a cardboard box. Then it moves into the box, and its fine cushion stays empty. */
export function Like() {
  return (
    <>
      <Part is="shadow" at={[107, -1.5]}>
        <ellipse cx="-42" rx="46" ry="3" className="moving-shadow" />
      </Part>
      <ellipse cx="141" cy="-1.500" rx="23" ry="2.400" className="moving-shadow" />
      <path
        d="M121 -16Q141 -22 161 -16Q157 -9 161 -2Q141 2 121 -2Q125 -9 121 -16Z"
        fill="#9d7cc4"
      />
      <path d="M125 -4Q142 -2 160 -6L161 -2Q141 2 121 -2Z" fill="#7d5da3" />
      <path
        d="M121 -16L118 -19M161 -16L164 -19M121 -2L118 0M161 -2L164 0"
        stroke="#ffdc70"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="141" cy="-10" r="2" fill="#7d5da3" />
      <path d="M66 -32L60 -40H96L104 -32Z" fill="#a8753f" />
      <Part is="cat" at={[42, -2]}>
        <Part is="tail" at={[-14, -6]}>
          <path
            d="M2 2C-14 4 -18 -8 -12 -18"
            fill="none"
            stroke="#d9924a"
            strokeWidth="6.500"
            strokeLinecap="round"
          />
        </Part>
        <path d="M-17 0C-20 -22 -12 -36 0 -36S19 -22 17 0Z" fill="#f0b368" />
        <path
          d="M-15 -14H-8M-15.500 -7H-9M-12 -21H-6"
          stroke="#d9924a"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
        <Part is="head" at={[2, -34]}>
          <g transform="translate(2 -13) scale(1.06)">
            <CatHead />
            <Part is="shut" at={[8.8, -1.5]}>
              <GladEyes lid="#f0b368" />
            </Part>
          </g>
        </Part>
      </Part>
      <Part is="box" at={[85, -1]}>
        <path d="M-22 -31H22V-2Q22 0 20 0H-20Q-22 0 -22 -2Z" fill="#c98f52" />
        <path d="M-22 -31H22V-25H-22Z" fill="#b57d43" />
        <path
          d="M-6 -12V-20M-9 -17L-6 -20.500L-3 -17M5 -12V-20M2 -17L5 -20.500L8 -17"
          stroke="#9c6a38"
          strokeWidth="1.900"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M-22 -31L-31 -25L-29 -20L-20 -26ZM22 -31L31 -25L29 -20L20 -26Z" fill="#d9a468" />
      </Part>
      <Part is="paws" at={[85, -32]}>
        <path d="M-13 6V-3M13 6V-3" stroke="#e5a253" strokeWidth="8" strokeLinecap="round" />
        <circle cx="-13" cy="5" r="4.400" fill="#fdf0d8" />
        <circle cx="13" cy="5" r="4.400" fill="#fdf0d8" />
      </Part>
      <Part is="hug" at={[50, -24]}>
        <path
          d="M0 0C10 -2 18 2 26 4"
          fill="none"
          stroke="#e5a253"
          strokeWidth="8.500"
          strokeLinecap="round"
        />
        <circle cx="27" cy="4" r="5" fill="#fdf0d8" />
      </Part>
      <Part is="heart" at={[100, -62]}>
        <path
          d="M0 12C-16 2 -16 -11 -7 -11C-3 -11 -1 -9 0 -6C1 -9 3 -11 7 -11C16 -11 16 2 0 12Z"
          fill="#e2584a"
        />
        <path
          d="M-8 -6Q-10 -4 -9 -1"
          fill="none"
          stroke="#f6a79d"
          strokeWidth="2.200"
          strokeLinecap="round"
        />
      </Part>
    </>
  );
}

export const likeActs: Acts = {
  shadow: {
    2: [
      [300, {}],
      [700, { sx: 0.56 }],
    ],
  },
  cat: {
    0: { x: -6 },
    1: [[340, { x: 0 }]],
    2: [
      [220, { sy: 0.9 }],
      [520, { x: 24, y: -15, sy: 1 }, "out"],
      [760, { x: 43, y: 2, sy: 1 }, "in"],
      [860, { y: 5 }],
      [1020, { y: 2 }],
    ],
  },
  head: {
    1: [
      [340, { r: 14 }],
      ...again(
        3,
        360,
        [
          [180, { r: 20, x: 3 }],
          [360, { r: 12, x: 0 }],
        ],
        340,
      ),
    ],
    2: [
      [220, { r: 0 }],
      [860, { r: 0 }],
      [1100, { r: -5 }],
      [1400, { r: 3 }],
    ],
  },
  tail: {
    1: again(3, 480, [
      [240, { r: 12 }],
      [480, { r: -4 }],
    ]),
    2: [
      [500, { r: -20 }],
      [760, { r: 0, o: 0 }],
    ],
  },
  shut: {
    0: { o: 0 },
    1: [
      [360, {}],
      [361, { o: 1 }],
    ],
    2: [
      [160, { o: 0 }],
      [1040, {}],
      [1041, { o: 1 }],
    ],
  },
  paws: {
    0: { o: 0 },
    2: [
      [860, {}],
      [861, { o: 1 }],
      [1100, { y: 1.5 }],
      [1300, { y: -1.5 }],
      [1500, { y: 1.5 }],
      [1700, { y: 0 }],
    ],
  },
  hug: {
    0: { r: 50, o: 0 },
    1: [
      [160, {}],
      [161, { o: 1 }],
      [380, { r: 0 }],
      ...again(
        3,
        360,
        [
          [180, { x: 2 }],
          [360, { x: 0 }],
        ],
        340,
      ),
    ],
    2: [[160, { r: 40, o: 0 }]],
  },
  box: {
    1: again(
      3,
      360,
      [
        [180, { r: 2 }],
        [360, { r: 0 }],
      ],
      340,
    ),
    2: [
      [720, {}],
      [820, { sx: 1.07, sy: 0.92 }],
      [980, { sx: 0.98, sy: 1.03 }],
      [1100, { sx: 1, sy: 1 }],
    ],
  },
  heart: {
    0: { o: 0, sx: 0.2, sy: 0.2, y: 8 },
    1: [
      [480, {}],
      [481, { o: 1 }],
      [780, { sx: 1.1, sy: 1.1, y: 0 }, "over"],
      [960, { sx: 1.3, sy: 1.3 }],
      [1120, { sx: 1, sy: 1 }],
      [1280, { sx: 1.3, sy: 1.3 }],
      [1440, { sx: 1.2, sy: 1.2 }],
    ],
    2: [
      [240, { o: 0 }],
      [1100, { x: 36, y: 0, sx: 0.3, sy: 0.3 }],
      [1101, { o: 1 }],
      [1380, { sx: 1.15, sy: 1.15 }, "over"],
    ],
  },
};
