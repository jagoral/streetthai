import type { Act, Acts, Key } from "./acting.ts";
import { Body, bodyActs } from "./body.tsx";
import { Football } from "./football.tsx";
import { DogHead } from "./heads.tsx";
import { Owl, outOfSight } from "./owl.tsx";
import { Part } from "./part.tsx";
import { runs } from "./running.ts";

/** Three owls in the stand follow the ball and lift their scarves at the goal. Then the head of the small one goes all the way round. */
export function WatchFootball() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#d5e3f1" />
      <path d="M-20 -62H186V-59H-20ZM-20 -36H186V-33H-20Z" fill="#b3c4da" />
      <g fill="#8fb0d4">
        {seats.map((x) => (
          <path
            key={x}
            d={`M${x - 8} -62V-74Q${x - 8} -78 ${x - 4} -78H${x + 4}Q${x + 8} -78 ${x + 8} -74V-62ZM${x - 8} -36V-49Q${x - 8} -53 ${x - 4} -53H${x + 4}Q${x + 8} -53 ${x + 8} -49V-36Z`}
          />
        ))}
      </g>
      <Owl name="left" at={[33, -22]} size={1.02} coat="#8b674c" shade="#71513a" />
      <Owl name="right" at={[133, -22]} size={1.02} coat="#7a8399" shade="#626b80" />
      <Owl name="small" at={[83, -21]} size={0.86} coat="#b98a58" shade="#9a7046" />
      <path d="M-20 -26H186V-15H-20Z" fill="#ffffff" />
      <path d="M-20 -26H186V-23.500H-20Z" fill="#8a98b3" />
      <path
        d="M-14 -21L-8 -17.500M6 -21L12 -17.500M26 -21L32 -17.500M46 -21L52 -17.500M66 -21L72 -17.500M86 -21L92 -17.500M106 -21L112 -17.500M126 -21L132 -17.500M146 -21L152 -17.500M166 -21L172 -17.500"
        stroke="#f4c23c"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M-20 -15H186V0H-20Z" fill="#7cbf6b" />
      <path d="M-20 -15H8L2 0H-20ZM40 -15H72L70 0H34ZM104 -15H136L140 0H104Z" fill="#8bca79" />
      <Part is="net" at={[150, -3]}>
        <path
          d="M0 -24L14 -16V0M4 -22V0M9 -19V0M0 -17H14M0 -10H14M0 -4H14"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1"
        />
      </Part>
      <path d="M150 -2V-28" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(0 -2) scale(.3)">
        <Body
          name="dog"
          coat="#e8dccb"
          shade="#cdbda8"
          belly="#fbf4ea"
          shorts={["#d9663a", "#ffffff"]}
          shoe="#33425c"
          head={<DogHead />}
        />
      </g>
      <Part is="ball">
        <g transform="scale(.66)">
          <Football />
        </g>
      </Part>
    </>
  );
}

const owls: Acts = Object.fromEntries(
  (
    [
      ["left", 0],
      ["small", 60],
      ["right", 110],
    ] as const
  ).flatMap(([name, later]): [string, Act][] => [
    [`${name}-owl`, cheer(later, name === "small" ? 10 : 6)],
    [`${name}-wing-left`, wing(-1, later)],
    [`${name}-wing-right`, wing(1, later)],
    [`${name}-banner`, banner(later)],
    [
      `${name}-worn`,
      {
        1: [
          [1120 + later, {}],
          [1121 + later, { o: 0 }],
        ],
        2: [
          [150, {}],
          [151, { o: 1 }],
        ],
      },
    ],
    [`${name}-face`, eyes(7)],
    [`${name}-pupils`, eyes(2)],
    [`${name}-nape`, { 0: { x: outOfSight } }],
    [
      `${name}-head`,
      {
        0: { r: -5 },
        1: [
          [150, {}],
          [1080, { r: 6 }],
        ],
        2: [
          [260, {}],
          [900, { r: -6 }],
          [1400, { r: 0 }],
        ],
      },
    ],
  ]),
);

const oneTurn = (from: number, length: number): readonly Key[] => [
  [from + length * 0.3, { x: outOfSight }, "linear"],
  [from + length * 0.3 + 1, { x: -outOfSight }],
  [from + length * 0.7, {}],
  [from + length, { x: 0 }, "linear"],
];

export const watchFootballActs: Acts = {
  ...owls,
  "small-face": {
    ...eyes(7),
    2: [[260, {}], [700, { x: 0 }], ...oneTurn(700, 620), [1500, { x: -7 }]],
  },
  "small-nape": {
    0: { x: -outOfSight },
    2: [
      [700, {}],
      [886, { x: 0 }, "linear"],
      [1134, {}],
      [1320, { x: outOfSight }, "linear"],
    ],
  },
  ...bodyActs(
    "dog",
    {
      x: 70,
      lean: 6,
      nearLeg: [-20, 20],
      farLeg: [24, 10],
      nearArm: [30, -60],
      farArm: [-30, -60],
    },
    [
      ...runs(2, 340, { lean: 10 }, 100).map(
        ([at, stance, ease]) =>
          [at, { ...stance, x: 70 + ((at - 100) * 250) / 680 }, ease] as const,
      ),
      [
        780,
        {
          x: 322,
          lean: -4,
          nearLeg: [44, 60],
          farLeg: [-8, 6],
          nearArm: [-40, -30],
          farArm: [30, -30],
          nearFoot: 20,
        },
      ],
      [
        870,
        {
          x: 334,
          lean: -14,
          nearLeg: [-68, 4],
          farLeg: [6, 2],
          nearArm: [60, -20],
          farArm: [-50, -20],
          nearFoot: 20,
        },
        "in",
      ],
      [1060, { nearFoot: 20 }],
      [1260, { lean: 0, nearLeg: [6, 4], farLeg: [-8, 4], nearArm: [20, -40], farArm: [-20, -40] }],
    ],
    [
      [420, {}],
      [560, { nearLeg: [-20, 50], farLeg: [-20, 50] }],
      [1400, { nearLeg: [6, 4], farLeg: [-8, 4], head: -24 }],
    ],
  ),
  ball: {
    0: { x: 31, y: -6 },
    1: [
      [160, {}],
      [330, { x: 52, r: 300 }, "linear"],
      [500, { x: 70, r: 600 }, "linear"],
      [680, { x: 92, r: 900 }, "linear"],
      [850, { x: 108, r: 1080 }, "linear"],
      [1040, { x: 157, y: -14, r: 1500 }, "linear"],
      [1240, { x: 156, y: -6, r: 1560 }, "in"],
    ],
    2: [
      [180, {}],
      [620, { x: 92, y: -82, r: 1000 }, "out"],
      [1000, { x: 22, y: -6, r: 500 }, "in"],
      [1130, { x: 14, y: -12, r: 420 }, "out"],
      [1260, { x: 8, y: -6, r: 340 }, "in"],
    ],
  },
  net: {
    1: [
      [1020, {}],
      [1090, { sx: 1.25 }, "out"],
      [1220, { sx: 0.95 }],
      [1360, { sx: 1 }],
    ],
  },
};

function eyes(reach: number): Act {
  return {
    0: { x: -reach },
    1: [
      [150, {}],
      [860, { x: reach * 0.6 }],
      [1080, { x: reach }],
    ],
    2: [
      [260, {}],
      [900, { x: -reach }],
      [1400, {}],
    ],
  };
}

function cheer(later: number, high: number): Act {
  return {
    1: [
      [1060 + later, {}],
      [1130 + later, { sy: 0.92, sx: 1.04 }],
      [1290 + later, { y: -high, sy: 1.05, sx: 0.98 }, "out"],
      [1430 + later, { y: 0, sy: 0.94, sx: 1.03 }, "in"],
      [1570 + later, { y: -high / 2, sy: 1.02, sx: 1 }, "out"],
      [1700 + later, { y: 0, sy: 1 }, "in"],
    ],
  };
}

function wing(side: -1 | 1, later: number): Act {
  return {
    1: [
      [1100 + later, {}],
      [1270 + later, { r: side * -148 }, "over"],
    ],
    2: [
      [60, { r: side * -148 }],
      [260, { r: 0 }],
    ],
  };
}

function banner(later: number): Act {
  return {
    0: { o: 0, y: 26, sx: 0.5 },
    1: [
      [1120 + later, {}],
      [1121 + later, { o: 1 }],
      [1290 + later, { y: 0, sx: 1 }, "over"],
      [1500 + later, { r: -4 }],
      [1700 + later, { r: 3 }],
    ],
    2: [
      [40, {}],
      [150, { y: 22, sx: 0.5 }],
      [151, { o: 0 }],
    ],
  };
}

const seats = [-8, 14, 36, 58, 80, 102, 124, 146, 168] as const;
