import type { Acts, Key } from "./acting.ts";
import { again } from "./acting.ts";
import { Note } from "./note.tsx";
import { Part } from "./part.tsx";

/** A frog sings into a microphone. Then it holds one note until its throat carries it off the ground. */
export function Sing() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#f6dfe8" />
      <path d="M60 -90L22 -8H144L106 -90Z" fill="#fff4f8" />
      <path d="M-20 -14H186V0H-20Z" fill="#c78aa6" />
      <path d="M-20 -14H186V-11H-20Z" fill="#dba3bb" />
      <Part is="shadow" at={[78, -6]}>
        <ellipse rx="30" ry="3.200" className="moving-shadow" />
      </Part>
      <Part is="frog" at={[78, -6]}>
        <Part is="legs" at={[0, -8]}>
          <path
            d="M-15 0C-27 -2 -28 8 -20 8H-6C-6 2 -9 0 -15 0ZM15 0C27 -2 28 8 20 8H6C6 2 9 0 15 0Z"
            fill="#6da24b"
          />
          <path d="M-25 8H-9M9 8H25" stroke="#f0a34a" strokeWidth="3" strokeLinecap="round" />
        </Part>
        <path d="M-20 -4C-23 -26 -14 -34 0 -34S23 -26 20 -4Q10 1 0 1T-20 -4Z" fill="#7fb95a" />
        <Part is="arm" at={[-16, -24]}>
          <path
            d="M0 0L-9 10L-4 15"
            fill="none"
            stroke="#6da24b"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Part>
        <Part is="head" at={[0, -32]}>
          <circle cx="-14" cy="-21" r="8.500" fill="#7fb95a" />
          <circle cx="14" cy="-21" r="8.500" fill="#7fb95a" />
          <ellipse cy="-7" rx="26" ry="16.500" fill="#7fb95a" />
          <Part is="eyes-open">
            <circle cx="-14" cy="-22" r="6" fill="#ffffff" />
            <circle cx="14" cy="-22" r="6" fill="#ffffff" />
            <circle cx="-12.500" cy="-21.500" r="3.400" fill="#33201c" />
            <circle cx="15.500" cy="-21.500" r="3.400" fill="#33201c" />
            <circle cx="-11.500" cy="-23" r="1.100" fill="#ffffff" />
            <circle cx="16.500" cy="-23" r="1.100" fill="#ffffff" />
          </Part>
          <Part is="eyes-shut">
            <path
              d="M-19 -20Q-14 -26 -9 -20M9 -20Q14 -26 19 -20"
              fill="none"
              stroke="#33201c"
              strokeWidth="2.400"
              strokeLinecap="round"
            />
          </Part>
          <ellipse cx="-19" cy="-6" rx="4" ry="2.600" fill="#f0a89a" />
          <ellipse cx="19" cy="-6" rx="4" ry="2.600" fill="#f0a89a" />
          <Part is="throat" at={[0, 3]}>
            <ellipse cy="5" rx="15" ry="10" fill="#e3f0b4" />
            <path
              d="M-9 1Q-7 -2 -3 -2.500"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Part>
          <Part is="mouth" at={[0, -3]}>
            <path d="M-15 -2Q0 -5 15 -2Q14 10 0 10T-15 -2Z" fill="#8e3b3f" />
            <ellipse cy="6" rx="8" ry="3.400" fill="#e5806f" />
          </Part>
          <Part is="smile" at={[0, -3]}>
            <path
              d="M-15 -2Q0 7 15 -2"
              fill="none"
              stroke="#4c7a34"
              strokeWidth="2.200"
              strokeLinecap="round"
            />
          </Part>
        </Part>
      </Part>
      <Part is="stand" at={[111, -4]}>
        <path d="M-10 0H10" stroke="#33425c" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M0 0V-30L-8 -38"
          fill="none"
          stroke="#33425c"
          strokeWidth="2.800"
          strokeLinejoin="round"
        />
        <g transform="translate(-9 -39) rotate(-48)">
          <path d="M-2.600 -1H2.600L2 11H-2Z" fill="#33425c" />
          <circle cy="-4" r="5.600" fill="#9aa6ba" />
          <path d="M-5.200 -4H5.200M0 -9.500V1.400" stroke="#6b7590" strokeWidth="1.100" />
        </g>
      </Part>
      <Part is="holding" at={[92, -26]}>
        <path
          d="M0 0L11 6L18 -1"
          fill="none"
          stroke="#6da24b"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Part>
      <Part is="note-1" at={[116, -52]}>
        <Note colour="#8a6bb0" />
      </Part>
      <Part is="note-2" at={[116, -52]}>
        <Note colour="#d9663a" isPair />
      </Part>
      <Part is="note-3" at={[116, -52]}>
        <Note colour="#3f7fae" />
      </Part>
      <Part is="note-4" at={[42, -52]}>
        <Note colour="#d9663a" />
      </Part>
    </>
  );
}

const float = (from: number, x: number, y: number): readonly Key[] => [
  [from, {}],
  [from + 80, { o: 1, sx: 0.8, sy: 0.8 }],
  [from + 420, { x: x * 0.6, y: y * 0.55, sx: 1.1, sy: 1.1, r: 12 }],
  [from + 850, { x, y, r: -8 }, "out"],
];
const gone: Key = [240, { o: 0 }];

export const singActs: Acts = {
  frog: {
    1: again(4, 400, [
      [200, { sy: 1.04, sx: 0.98 }],
      [400, { sy: 0.98, sx: 1.01 }],
    ]),
    2: [
      [300, { sy: 0.9, sx: 1.05 }],
      [560, { sy: 1, sx: 1 }],
      [900, { y: -2 }],
      [1500, { y: -13, r: -5 }],
      [1900, { y: -10, r: 4 }],
    ],
  },
  shadow: {
    2: [
      [900, {}],
      [1500, { sx: 0.6, o: 0.6 }],
      [1900, { sx: 0.66 }],
    ],
  },
  legs: {
    2: [
      [900, {}],
      [1300, { sy: 1.35 }],
      [1900, { sy: 1.3 }],
    ],
  },
  arm: {
    1: again(2, 800, [
      [400, { r: 30 }],
      [800, { r: -6 }],
    ]),
    2: [
      [600, { r: 70 }],
      [1500, { r: 110 }],
      [1900, { r: 96 }],
    ],
  },
  head: {
    1: [
      [200, { r: -5 }],
      [600, { r: 5 }],
      [1000, { r: -5 }],
      [1400, { r: 4 }],
      [1600, { r: -4 }],
    ],
    2: [
      [300, { r: 0, y: 3 }],
      [600, { y: 0, r: -4 }],
      [1500, { r: 0 }],
    ],
  },
  mouth: {
    0: { sy: 0, sx: 0.8, o: 0 },
    1: [
      [30, { o: 1 }],
      [160, { sy: 1, sx: 0.9 }],
      [360, { sy: 0.45 }],
      [560, { sy: 1.1, sx: 0.8 }],
      [760, { sy: 0.4, sx: 1 }],
      [960, { sy: 1.15, sx: 0.9 }],
      [1500, { sy: 1.05 }],
    ],
    2: [
      [300, { sy: 0.2, sx: 0.5 }],
      [560, { sy: 0.8, sx: 0.6 }],
      [1900, { sy: 0.7, sx: 0.55 }],
    ],
  },
  smile: { 1: [[60, { o: 0 }]] },
  throat: {
    0: { sx: 0.8, sy: 0.55 },
    1: [
      [160, { sx: 1, sy: 1 }],
      [360, { sx: 0.85, sy: 0.7 }],
      [560, { sx: 1.1, sy: 1.15 }],
      [760, { sx: 0.85, sy: 0.7 }],
      [1000, { sx: 1.2, sy: 1.3 }],
    ],
    2: [
      [300, { sx: 0.8, sy: 0.6 }],
      [900, { sx: 1.6, sy: 2 }],
      [1500, { sx: 1.85, sy: 2.35 }, "out"],
      [1900, { sx: 1.8, sy: 2.25 }],
    ],
  },
  "eyes-open": {
    1: [
      [900, {}],
      [960, { o: 0 }],
    ],
    2: [
      [280, { o: 1 }],
      [500, {}],
      [540, { o: 0 }],
      [1240, {}],
      [1280, { o: 1 }],
    ],
  },
  "eyes-shut": {
    0: { o: 0 },
    1: [
      [900, {}],
      [960, { o: 1 }],
    ],
    2: [
      [280, { o: 0 }],
      [500, {}],
      [540, { o: 1 }],
      [1240, {}],
      [1280, { o: 0 }],
    ],
  },
  stand: {
    1: again(2, 800, [
      [400, { r: -3 }],
      [800, { r: 2 }],
    ]),
    2: [
      [900, { r: 0 }],
      [1500, { r: 5 }],
      [1900, { r: 3 }],
    ],
  },
  holding: {
    2: [
      [900, {}],
      [1500, { y: -9, r: 18 }],
      [1900, { y: -7, r: 14 }],
    ],
  },
  "note-1": {
    0: { o: 0, sx: 0.3, sy: 0.3 },
    1: float(140, 36, -10),
    2: [gone, [260, { x: 0, y: 0 }], ...float(700, 38, -4)],
  },
  "note-2": {
    0: { o: 0, sx: 0.3, sy: 0.3 },
    1: float(480, 20, -20),
    2: [gone, [260, { x: 0, y: 0 }], ...float(900, 24, -22)],
  },
  "note-3": {
    0: { o: 0, sx: 0.3, sy: 0.3 },
    1: float(860, 40, 14),
    2: [gone, [260, { x: 0, y: 0 }], ...float(1100, 42, 18)],
  },
  "note-4": {
    0: { o: 0, sx: 0.3, sy: 0.3 },
    1: float(640, -20, -14),
    2: [gone, [260, { x: 0, y: 0 }], ...float(1000, -24, -10)],
  },
};
