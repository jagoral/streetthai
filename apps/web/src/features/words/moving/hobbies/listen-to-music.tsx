import { again, type Act, type Acts, type Key } from "./acting.ts";
import { FrontElephant } from "./front-elephant.tsx";
import { Note } from "./note.tsx";
import { Part } from "./part.tsx";

/** An elephant listens with headphones, and its ears beat time. Then the ears clap. */
export function ListenToMusic() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#e3ddf6" />
      <circle cx="83" cy="-40" r="44" fill="#efeafb" />
      <path d="M-20 -12H186V0H-20Z" fill="#b9acdf" />
      <ellipse cx="83" cy="-5" rx="34" ry="3.400" className="moving-shadow" />
      <Part is="elephant" at={[83, -5]}>
        <g transform="scale(1.02)">
          <FrontElephant>
            <path
              d="M-19 -3C-21 -34 21 -34 19 -3"
              fill="none"
              stroke="#d9543f"
              strokeWidth="4.500"
              strokeLinecap="round"
            />
            <Part is="clap-left" at={[-17, -9]}>
              <path d="M2 -10C-12 -21 -30 -12 -28 6C-27 19 -13 22 1 13Z" fill="#8a99b3" />
            </Part>
            <Part is="clap-right" at={[17, -9]}>
              <path d="M-2 -10C12 -21 30 -12 28 6C27 19 13 22 -1 13Z" fill="#8a99b3" />
            </Part>
            <Part is="calm" at={[0, -3]}>
              <path
                d="M-13 0Q-9 -5 -5 0M5 0Q9 -5 13 0"
                fill="none"
                stroke="#33201c"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </Part>
            <Part is="phones">
              <rect x="-24.500" y="-11" width="9" height="17" rx="4.500" fill="#33425c" />
              <rect x="15.500" y="-11" width="9" height="17" rx="4.500" fill="#33425c" />
              <rect x="-26" y="-8" width="5" height="11" rx="2.500" fill="#d9543f" />
              <rect x="21" y="-8" width="5" height="11" rx="2.500" fill="#d9543f" />
            </Part>
            <Part is="clap" at={[0, -24]}>
              <path
                d="M0 -12V-19M-9 -9L-13 -15M9 -9L13 -15"
                stroke="#f4b52e"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </Part>
          </FrontElephant>
        </g>
      </Part>
      <Part is="note-1" at={[118, -60]}>
        <Note colour="#8a5bb5" isPair />
      </Part>
      <Part is="note-2" at={[48, -60]}>
        <Note colour="#d9663a" />
      </Part>
      <Part is="note-3" at={[118, -60]}>
        <Note colour="#3f7fae" />
      </Part>
      <Part is="note-4" at={[48, -60]}>
        <Note colour="#2f8f7c" isPair />
      </Part>
    </>
  );
}

const beat = 400;

const together = (side: -1 | 1): readonly Key[] => [
  [0, { r: side * -20, sx: 1 }],
  [160, { r: side * -96, sx: 0.8 }, "in"],
  [220, {}],
  [400, { r: side * -20, sx: 1 }, "out"],
];

export const listenToMusicActs: Acts = {
  elephant: {
    1: again(4, beat, [
      [90, { sy: 0.95, sx: 1.03 }, "out"],
      [300, { sy: 1.02, sx: 0.99 }],
      [400, { sy: 1, sx: 1 }],
    ]),
    2: again(
      3,
      480,
      [
        [160, {}],
        [220, { y: 0, sy: 0.94, sx: 1.03 }],
        [380, { y: -5, sy: 1.03, sx: 1 }],
        [480, { y: 0, sy: 1 }],
      ],
      220,
    ),
  },
  "elephant-head": {
    1: [
      [90, { r: -7 }],
      [490, { r: 7 }],
      [890, { r: -7 }],
      [1290, { r: 7 }],
      [1700, { r: -5 }],
    ],
    2: [
      [200, { r: 0 }],
      [1700, {}],
      [1900, { r: 5 }],
    ],
  },
  "elephant-ear-left": ear(-1),
  "elephant-ear-right": ear(1),
  "elephant-trunk": {
    1: again(2, 800, [
      [300, { r: 16 }],
      [700, { r: -14 }],
    ]),
    2: again(2, 800, [
      [300, { r: 16 }],
      [700, { r: -14 }],
    ]),
  },
  "elephant-eyes": { 1: [[60, { o: 0 }]] },
  calm: { 0: { o: 0 }, 1: [[60, { o: 1 }]] },
  phones: {
    1: again(4, beat, [
      [90, { sx: 1.07 }, "out"],
      [300, { sx: 1 }],
    ]),
  },
  "clap-left": clapping(-1),
  "clap-right": clapping(1),
  clap: {
    0: { o: 0, sx: 0.6, sy: 0.6 },
    1: [],
    2: again(
      3,
      480,
      [
        [0, { o: 0, sx: 0.6, sy: 0.6 }],
        [150, {}],
        [170, { o: 1 }],
        [260, { sx: 1.1, sy: 1.1 }, "out"],
        [360, { o: 0 }],
      ],
      220,
    ),
  },
  "note-1": float(120, 28, -8),
  "note-2": float(420, -28, -10),
  "note-3": float(820, 34, 26),
  "note-4": float(700, -30, 28),
};

function ear(side: -1 | 1): Act {
  return {
    0: { r: 0 },
    1: again(4, beat, [
      [90, { sx: 1.12, r: side * -10 }, "out"],
      [300, { sx: 0.62, r: side * 4 }],
      [400, { sx: 0.8, r: 0 }],
    ]).concat([[1720, { sx: 1.08, r: side * -6 }]]),
    2: [
      [199, {}],
      [200, { o: 0 }],
      [1700, {}],
      [1701, { o: 1 }],
    ],
  };
}

function clapping(side: -1 | 1): Act {
  return {
    0: { o: 0 },
    1: [],
    2: [
      [199, {}],
      [200, { o: 1 }],
      ...again(3, 480, together(side), 220),
      [1700, {}],
      [1701, { o: 0 }],
    ],
  };
}

function float(from: number, x: number, y: number): Act {
  const rise = (at: number): readonly Key[] => [
    [at, {}],
    [at + 90, { o: 1, sx: 0.9, sy: 0.9 }],
    [at + 420, { x: x * 0.6, y: y * 0.5, r: 14, sx: 1.15, sy: 1.15 }],
    [at + 860, { x, y, r: -8 }, "out"],
  ];
  return {
    0: { o: 0, sx: 0.3, sy: 0.3 },
    1: rise(from),
    2: [[180, { o: 0 }], [200, { x: 0, y: 0, sx: 0.3, sy: 0.3 }], ...rise(from + 300)],
  };
}
