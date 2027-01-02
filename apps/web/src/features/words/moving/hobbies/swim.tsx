import { again, type Act, type Acts, type Key } from "./acting.ts";
import { Part } from "./part.tsx";

/** A penguin swims with a rubber ring. Then it dives out of the ring, and comes back up through it. */
export function Swim() {
  return (
    <>
      <path d="M-70 -90H236V0H-70Z" fill="#eaf5f8" />
      <path d="M-70 -62H236V-52H-70Z" fill="#ffffff" />
      <path d="M-70 -56H236V-52H-70Z" fill="#cfdfe8" />
      <path d="M-70 -52H236V0H-70Z" fill="#86cdea" />
      <path d="M-70 -14H236V0H-70Z" fill="#63b7dc" />
      <path
        d="M12 -14V0M46 -14V0M80 -14V0M114 -14V0M148 -14V0M-70 -14H236"
        stroke="#8fd0ea"
        strokeWidth="1.600"
      />
      <Part is="ring-back" at={[100, -41]}>
        <path d="M-19 0A19 6.500 0 0 1 19 0" fill="none" stroke="#c4463a" strokeWidth="8" />
        <path d="M-7 -6A19 6.500 0 0 1 7 -6" fill="none" stroke="#f1f1f1" strokeWidth="8" />
      </Part>
      <Part is="swimmer">
        <Part is="body">
          <Part is="foot-far" at={[-22, 1]}>
            <path d="M2 -2L-11 -5Q-15 -2 -11 2L2 2Z" fill="#d97b2a" />
          </Part>
          <Part is="foot-near" at={[-22, 4]}>
            <path d="M2 -2L-11 -5Q-15 -2 -11 2L2 2Z" fill="#f0973c" />
          </Part>
          <Part is="flipper-far" at={[10, -2]}>
            <path d="M-4 0C-5 10 -3 19 0 22C4 19 5 9 4 0Z" fill="#2f3c56" />
          </Part>
          <Part is="ring-worn" at={[-4, 0]}>
            <path
              d="M0 -16.500A6 16.500 0 0 1 0 16.500"
              fill="none"
              stroke="#c4463a"
              strokeWidth="8"
            />
          </Part>
          <path
            d="M-26 1C-22 -13 -4 -15 8 -13C18 -12 24 -7 24 1C24 10 14 13 2 13S-22 9 -26 1Z"
            fill="#42516f"
          />
          <path d="M-20 5C-10 7 10 7 23 1C24 10 14 13 2 13S-16 10 -20 5Z" fill="#ffffff" />
          <Part is="ring-worn" at={[-4, 0]}>
            <path
              d="M0 -16.500A6 16.500 0 0 0 0 16.500"
              fill="none"
              stroke="#e2584a"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M0 -16.500A6 16.500 0 0 0 0 16.500"
              fill="none"
              stroke="#ffffff"
              strokeWidth="8"
              strokeDasharray="8 9"
              strokeDashoffset="-9"
            />
          </Part>
          <Part is="head" at={[24, -4]}>
            <circle cx="3" cy="-3" r="13" fill="#42516f" />
            <path
              d="M4 -7C9 -11 16 -7 15.500 0C15 7 8 10 3 8.500C-2 6 -1 -3 4 -7Z"
              fill="#ffffff"
            />
            <path d="M14 -2L25 2L13.500 5.500Z" fill="#f0973c" />
            <path d="M13.500 2.500L22 2.500" stroke="#c26a1c" strokeWidth="1.200" />
            <path
              d="M-10 -4C-11 -13 -4 -17.500 3 -17.500S16 -13 15.500 -6Q3 -13 -10 -4Z"
              fill="#f4c23c"
            />
            <path d="M-10 -4Q3 -13 15.500 -6" fill="none" stroke="#ffffff" strokeWidth="2" />
            <path d="M-9 -1L6 -2" stroke="#d9543f" strokeWidth="2.400" />
            <ellipse
              cx="9"
              cy="-2"
              rx="5"
              ry="4.600"
              fill="#d8f1fb"
              stroke="#d9543f"
              strokeWidth="2.200"
            />
            <circle cx="10.500" cy="-2" r="2.300" fill="#33201c" />
            <circle cx="11.200" cy="-2.900" r=".8" fill="#ffffff" />
          </Part>
          <Part is="flipper-near" at={[9, -3]}>
            <path d="M-4.500 0C-6 11 -3 20 0 23C5 20 6 10 4.500 0Q0 -4 -4.500 0Z" fill="#33415e" />
          </Part>
        </Part>
      </Part>
      <Part is="ring-front" at={[100, -41]}>
        <path d="M-19 0A19 6.500 0 0 0 19 0" fill="none" stroke="#e2584a" strokeWidth="8" />
        <path d="M-6 6.200A19 6.500 0 0 0 6 6.200" fill="none" stroke="#ffffff" strokeWidth="8" />
      </Part>
      <path d="M-70 -36H236V0H-70Z" fill="#5fb9e2" opacity=".42" />
      <Part is="waves">
        <path
          d="M-60 -37Q-51 -43 -42 -37T-24 -37T-6 -37T12 -37T30 -37T48 -37T66 -37T84 -37T102 -37T120 -37T138 -37T156 -37T174 -37T192 -37T210 -37T228 -37T246 -37T264 -37V-32H-60Z"
          fill="#d9f2fb"
        />
      </Part>
      <Part is="splash" at={[0, -38]}>
        <path
          d="M-3 0C-6 -8 -11 -11 -16 -10M3 -1C2 -10 -2 -15 -8 -18M-17 -17L-18 -18M-22 -5L-23 -5"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.200"
          strokeLinecap="round"
        />
      </Part>
      <Part is="plop" at={[118, -37]}>
        <path
          d="M-9 0C-13 -9 -19 -12 -25 -10M9 0C13 -9 19 -12 25 -10M-3 -3C-4 -12 -8 -17 -12 -20M3 -3C4 -12 8 -17 12 -20"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.200"
          strokeLinecap="round"
        />
      </Part>
      <Part is="burst" at={[100, -39]}>
        <path
          d="M-16 0C-20 -10 -27 -14 -34 -12M16 0C20 -10 27 -14 34 -12M-12 -4C-14 -15 -19 -21 -25 -24M12 -4C14 -15 19 -21 25 -24"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.400"
          strokeLinecap="round"
        />
      </Part>
      <Part is="bubbles" at={[60, -16]}>
        <g fill="none" stroke="#e4f6fd" strokeWidth="1.800">
          <circle r="3" />
          <circle cx="-9" cy="4" r="2" />
          <circle cx="-16" cy="-1" r="2.600" />
        </g>
      </Part>
    </>
  );
}

const kicks = again(8, 220, [
  [0, { r: 16 }],
  [110, { r: -16 }],
  [220, { r: 16 }],
]);

const emptyRing: Act = {
  0: { o: 0 },
  1: [],
  2: [
    [150, {}],
    [151, { o: 1, y: -6 }],
    [400, { y: 3 }, "in"],
    [560, { y: -2, r: 4 }],
    [760, { y: 1, r: -3 }],
    [980, { y: 0, r: 0 }],
    [1120, { y: -5, sx: 1.08 }, "out"],
    [1480, { y: 5, sx: 1 }, "in"],
    [1640, { y: -2 }],
    [1800, { y: 1 }],
  ],
};

const splashes: readonly Key[] = [
  [100, {}],
  [220, { o: 1, sx: 1, sy: 1, x: 12 }, "out"],
  ...again(
    3,
    440,
    [
      [200, { sx: 0.7, sy: 0.55 }],
      [440, { sx: 1.05, sy: 1.05 }],
    ],
    220,
  ),
  [1760, { sx: 0.9, sy: 0.8 }],
];

export const swimActs: Acts = {
  swimmer: {
    0: { x: 30, y: -40 },
    1: [
      [60, {}],
      [1760, { x: 100 }, "linear"],
    ],
    2: [
      [160, { x: 104, y: -49 }, "out"],
      [400, { x: 122, y: -41 }, "in"],
      [540, { x: 124, y: -41 }],
      [680, { x: 116, y: -26 }],
      [820, { x: 98, y: -19 }],
      [980, { x: 99, y: -14 }, "in"],
      [1230, { x: 100, y: -47 }, "out"],
      [1480, { x: 100, y: -36 }, "in"],
      [1640, { y: -45 }, "out"],
      [1800, { y: -40 }],
    ],
  },
  body: {
    1: again(4, 440, [
      [110, { r: -5, y: -2 }],
      [330, { r: 3, y: 1 }],
      [440, { r: 0, y: 0 }],
    ]),
    2: [
      [160, { r: -10 }],
      [400, { r: 58, sx: 0.8, sy: 0.8 }],
      [540, { r: 96 }],
      [680, { r: 150 }],
      [820, { r: 205 }],
      [980, { r: 270 }],
      [1230, { sx: 1, sy: 1 }],
      [1480, { r: 270 }],
      [1640, { r: 264 }],
      [1800, { r: 270 }],
    ],
  },
  head: {
    1: again(2, 880, [
      [220, { r: -8 }],
      [660, { r: 4 }],
      [880, { r: 0 }],
    ]),
    2: [
      [420, { r: 0 }],
      [980, { r: 0 }],
      [1230, { r: 40, x: -2 }],
      [1480, { r: 84, x: -4, y: 1 }],
      [1800, { r: 84 }],
    ],
  },
  "flipper-near": {
    0: { r: -60 },
    1: [
      [60, {}],
      [1700, { r: -60 + 1080 }, "linear"],
      [1760, { r: 1030 }],
    ],
    2: [
      [160, { r: 1080 + 60 }],
      [980, { r: 1080 + 74 }],
      [1230, { r: 1080 + 70 }, "out"],
      [1480, { r: 1080 + 20 }],
      [1640, { r: 1080 + 46 }],
      [1800, { r: 1080 + 34 }],
    ],
  },
  "flipper-far": {
    0: { r: 120 },
    1: [
      [60, {}],
      [1700, { r: 1200 }, "linear"],
      [1760, { r: 1170 }],
    ],
    2: [
      [160, { r: 1080 + 60 }],
      [980, { r: 1080 + 74 }],
      [1230, { r: 1080 + 150 }, "out"],
      [1480, { r: 1080 + 225 }],
      [1640, { r: 1080 + 195 }],
      [1800, { r: 1080 + 222 }],
    ],
  },
  "foot-near": { 1: kicks, 2: kicks },
  "foot-far": {
    1: again(8, 220, [
      [0, { r: -16 }],
      [110, { r: 16 }],
      [220, { r: -16 }],
    ]),
    2: again(8, 220, [
      [0, { r: -16 }],
      [110, { r: 16 }],
      [220, { r: -16 }],
    ]),
  },
  "ring-worn": {
    1: again(4, 440, [
      [220, { r: 5 }],
      [440, { r: -5 }],
    ]),
    2: [
      [150, {}],
      [151, { o: 0 }],
    ],
  },
  "ring-back": emptyRing,
  "ring-front": emptyRing,
  waves: { 1: [[1760, { x: -36 }, "linear"]], 2: [[1800, { x: -72 }, "linear"]] },
  splash: {
    0: { o: 0, sx: 0.4, sy: 0.4, x: 4 },
    1: splashes.map(([at, pose, ease]) => [
      at,
      at > 220 ? { ...pose, x: 12 + ((at - 220) * 61) / 1540 } : pose,
      ease,
    ]),
    2: [[180, { o: 0 }]],
  },
  plop: {
    0: { o: 0, sx: 0.4, sy: 0.3 },
    1: [],
    2: [
      [330, {}],
      [331, { o: 1 }],
      [520, { sx: 1.1, sy: 1.1 }, "out"],
      [700, { sx: 1.3, sy: 0.5, o: 0 }, "in"],
    ],
  },
  burst: {
    0: { o: 0, sx: 0.4, sy: 0.3 },
    1: [],
    2: [
      [1040, {}],
      [1041, { o: 1 }],
      [1200, { sx: 1.05, sy: 1.15 }, "out"],
      [1400, { sx: 1.2, sy: 0.3, o: 0 }, "in"],
      [1450, { sx: 0.5, sy: 0.3 }],
      [1480, { o: 1 }],
      [1600, { sx: 1, sy: 0.7 }, "out"],
      [1800, { sy: 0.3, o: 0 }, "in"],
    ],
  },
  bubbles: {
    0: { o: 0 },
    1: [],
    2: [
      [480, {}],
      [520, { o: 0.9, x: 50 }],
      [900, { x: 36, y: -10 }],
      [1100, { y: -16, o: 0 }],
    ],
  },
};
