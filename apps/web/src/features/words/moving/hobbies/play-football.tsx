import type { Acts } from "./acting.ts";
import { Body, bodyActs, type Stance } from "./body.tsx";
import { Football } from "./football.tsx";
import { ChickHead, DogHead } from "./heads.tsx";
import { Part } from "./part.tsx";
import { runs } from "./running.ts";
import { Shirt } from "./shirt.tsx";

/** A dog scores past a chick that dives for the ball. Then the chick catches the next shot, and flies into the net with it. */
export function PlayFootball() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#cfe8f7" />
      <path d="M-20 -36Q0 -48 22 -40T70 -42T122 -41T186 -40V-20H-20Z" fill="#a9d6a2" />
      <path d="M-20 -28H186V0H-20Z" fill="#7cc06b" />
      <path d="M-20 -28H8L-8 0H-20ZM42 -28H76L68 0H28ZM110 -28H142L148 0H108Z" fill="#8ccc7a" />
      <path d="M96 -28H186M96 -28L84 -7H186" fill="none" stroke="#e9f7e2" strokeWidth="1.600" />
      <path d="M116 -14V-70L134 -76V-26ZM134 -76H178V-26H134Z" fill="#ffffff" opacity=".28" />
      <Part is="net" at={[156, -52]}>
        <path
          d="M-22 -24V26M-14 -24V26M-6 -24V26M2 -24V26M10 -24V26M-22 -16H22M-22 -8H22M-22 0H22M-22 8H22M-22 16H22M-22 25H22"
          stroke="#ffffff"
          strokeWidth="1.100"
        />
      </Part>
      <path
        d="M122 -72V-18M128 -74V-22M116 -60L134 -65M116 -49L134 -54M116 -38L134 -43M116 -27L134 -32"
        stroke="#ffffff"
        strokeWidth="1.100"
      />
      <Part is="ball-far">
        <Football />
      </Part>
      <Part is="chick-shadow" at={[0, -12]}>
        <ellipse rx="10" ry="1.800" className="moving-shadow" />
      </Part>
      <g transform="translate(256 -12) scale(-.46 .46)">
        <Body
          name="chick"
          coat="#fbd65c"
          shade="#e8b534"
          belly="#fdeaa3"
          shorts={["#33425c", "#ffffff"]}
          shoe="#ef8a34"
          hand="#ffffff"
          worn={<Shirt colour="#8a6bb0" />}
          head={<ChickHead />}
        />
      </g>
      <path
        d="M116 -13V-70H182"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4.200"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Part is="dog">
        <ellipse cy="-4" rx="17" ry="2.600" className="moving-shadow" />
        <g transform="translate(0 -4) scale(.86)">
          <Body
            name="striker"
            coat="#e8dccb"
            shade="#cdbda8"
            belly="#fbf4ea"
            shorts={["#ffffff", "#3f6fb5"]}
            shoe="#33425c"
            worn={<Shirt colour="#3f6fb5" />}
            head={<DogHead />}
            tail={
              <path
                d="M0 0C-9 1 -15 -5 -15 -15"
                fill="none"
                stroke="#8a6248"
                strokeWidth="5"
                strokeLinecap="round"
              />
            }
          />
        </g>
      </Part>
      <Part is="ball">
        <Football />
      </Part>
    </>
  );
}

const upright: Stance = {
  up: 0,
  lean: 0,
  head: 0,
  nearLeg: [8, 2],
  farLeg: [-10, 4],
  nearArm: [18, -40],
  farArm: [-24, -44],
};
const cheer: Stance = {
  lean: -6,
  head: -8,
  nearArm: [134, -18],
  farArm: [-136, 16],
};

export const playFootballActs: Acts = {
  dog: {
    0: { x: 20 },
    1: [
      [360, { x: 44 }, "linear"],
      [520, { x: 52 }, "out"],
      [980, {}],
      [1400, { x: 58 }],
    ],
    2: [
      [300, { x: 50 }],
      [820, {}],
      [1000, { x: 58 }, "in"],
    ],
  },
  ...bodyActs(
    "striker",
    { ...upright, tail: 0 },
    [
      ...runs(1, 360, { lean: 12, head: -6 }),
      [
        450,
        {
          up: 0,
          lean: -10,
          head: 4,
          nearLeg: [52, 70],
          farLeg: [-22, 10],
          nearArm: [-60, -20],
          farArm: [56, -20],
          nearFoot: 30,
        },
      ],
      [
        570,
        {
          lean: -20,
          head: 12,
          nearLeg: [-78, 6],
          farLeg: [10, 0],
          nearArm: [74, -10],
          farArm: [-76, -14],
          nearFoot: 34,
          tail: 20,
        },
        "in",
      ],
      [760, { lean: -22, nearLeg: [-90, 2] }],
      [
        980,
        {
          lean: 8,
          head: -4,
          nearLeg: [-34, 60],
          farLeg: [-30, 58],
          nearArm: [40, -30],
          farArm: [30, -30],
        },
      ],
      [1180, { ...cheer, up: 20, nearLeg: [22, 60], farLeg: [-34, 66], tail: -20 }, "out"],
      [1400, { up: 0, nearLeg: [-14, 30], farLeg: [-22, 32], tail: 20 }, "in"],
      [1520, { up: 8, nearLeg: [8, 2], farLeg: [-12, 6], tail: -16 }, "out"],
      [1660, { up: 0, tail: 14 }, "in"],
    ],
    [
      [300, { ...upright, up: 0, tail: 14 }],
      [640, { lean: 6, nearLeg: [-8, 20], farLeg: [-18, 24], tail: -10 }],
      [
        900,
        {
          lean: -10,
          head: 4,
          nearLeg: [52, 70],
          farLeg: [-22, 10],
          nearArm: [-60, -20],
          farArm: [56, -20],
          nearFoot: 30,
        },
      ],
      [
        1020,
        {
          lean: -20,
          head: 12,
          nearLeg: [-78, 6],
          farLeg: [10, 0],
          nearArm: [74, -10],
          farArm: [-76, -14],
          nearFoot: 34,
          tail: 20,
        },
        "in",
      ],
      [1240, { lean: -24, nearLeg: [-96, 2], nearFoot: 34 }, "out"],
      [1700, { lean: -18, nearLeg: [-84, 4], nearFoot: 34, tail: -10 }],
      [1900, { nearFoot: 34, tail: 16 }],
    ],
  ),
  ball: {
    0: { x: 62, y: -8 },
    1: [
      [555, {}],
      [700, { x: 104, y: -44, r: 260 }, "out"],
      [840, { x: 150, y: -58, r: 520, sx: 0.8, sy: 0.8 }, "linear"],
      [841, { o: 0 }],
    ],
    2: [
      [560, { x: 134, y: -18, r: 0 }],
      [561, { o: 1 }],
      [760, { x: 98, y: -24 }, "linear"],
      [930, { x: 69, y: -8, r: -420, sx: 1, sy: 1 }, "in"],
      [1010, {}],
      [1190, { x: 136, y: -36, r: 60, sx: 0.8, sy: 0.8 }, "linear"],
      [1360, { x: 149, y: -46 }, "out"],
      [1600, { x: 146, y: -24 }, "in"],
      [1720, { y: -27 }, "out"],
      [1840, { y: -24 }, "in"],
    ],
  },
  "ball-far": {
    0: { x: 150, y: -58, o: 0, sx: 0.8, sy: 0.8 },
    1: [
      [839, {}],
      [840, { o: 1 }],
      [920, { x: 158, y: -56, r: 90 }, "out"],
      [1160, { x: 152, y: -18, r: 200 }, "in"],
      [1280, { x: 148, y: -27, r: 260 }, "out"],
      [1400, { x: 145, y: -18, r: 320 }, "in"],
    ],
    2: [
      [300, {}],
      [500, { x: 134 }],
      [560, {}],
      [561, { o: 0 }],
    ],
  },
  net: {
    1: [
      [840, {}],
      [920, { x: 5, sx: 1.1, sy: 1.05 }, "out"],
      [1180, { x: -1, sx: 0.98, sy: 1 }],
      [1360, { x: 0, sx: 1 }],
    ],
    2: [
      [1240, {}],
      [1370, { x: 8, sx: 1.18, sy: 1.08 }, "out"],
      [1620, { x: -1, sx: 0.98, sy: 1 }],
      [1800, { x: 0, sx: 1 }],
    ],
  },
  "chick-shadow": {
    0: { x: 142 },
    1: [
      [600, {}],
      [820, { x: 142, sx: 0.7 }],
      [1060, { x: 142, sx: 1.2 }],
    ],
    2: [
      [420, { sx: 1 }],
      [1190, {}],
      [1360, { x: 154, sx: 0.7 }],
      [1600, { x: 152, sx: 1.1 }],
    ],
  },
  ...bodyActs(
    "chick",
    { x: 252, nearLeg: [-20, 40], farLeg: [-28, 44], nearArm: [-60, -20], farArm: [50, 10] },
    [
      [420, { lean: 8 }],
      [600, { nearLeg: [-34, 62], farLeg: [-40, 64], lean: 14 }],
      [
        820,
        {
          x: 246,
          up: 46,
          lean: 40,
          head: -24,
          nearLeg: [30, 20],
          farLeg: [10, 40],
          nearArm: [-172, 0],
          farArm: [-184, 4],
          nearFoot: 40,
          farFoot: 40,
        },
        "out",
      ],
      [
        1060,
        {
          x: 243,
          up: -9,
          lean: 86,
          head: -44,
          nearLeg: [84, 4],
          farLeg: [76, 6],
          nearFoot: 60,
          farFoot: 60,
        },
        "in",
      ],
      [1200, { up: -7, head: -38 }],
      [1320, { up: -9, head: -46 }],
    ],
    [
      [320, { ...upright, x: 254, nearLeg: [40, 50], nearArm: [40, -30], farArm: [-40, -30] }],
      [480, {}],
      [
        570,
        { lean: -14, nearLeg: [-70, 6], nearArm: [60, -10], farArm: [-60, -10], nearFoot: 30 },
        "in",
      ],
      [
        820,
        {
          ...upright,
          nearLeg: [-20, 40],
          farLeg: [-28, 44],
          nearArm: [-60, -20],
          farArm: [-50, -20],
        },
      ],
      [1080, {}],
      [1190, { x: 252, nearArm: [-82, -8], farArm: [-88, -6] }],
      [
        1360,
        {
          x: 220,
          up: 38,
          lean: 14,
          head: -6,
          nearLeg: [-60, 10],
          farLeg: [-72, 14],
          nearFoot: 20,
          farFoot: 20,
        },
        "out",
      ],
      [
        1600,
        {
          x: 226,
          up: 0,
          lean: -10,
          head: 0,
          nearLeg: [-84, 6],
          farLeg: [-78, 8],
          nearArm: [-56, -30],
          farArm: [-62, -30],
        },
        "in",
      ],
      [1720, { up: 5 }, "out"],
      [1840, { up: 0 }, "in"],
    ],
  ),
};
