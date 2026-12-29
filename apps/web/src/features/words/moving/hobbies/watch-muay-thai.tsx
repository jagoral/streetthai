import type { Acts } from "./acting.ts";
import { Body, bodyActs, type Stance, type StanceKey } from "./body.tsx";
import { BoxingGlove } from "./boxing-glove.tsx";
import { BearHead, CatHead, ChickHead, DogHead, Eyes, MouseHead } from "./heads.tsx";
import { Part } from "./part.tsx";
import { Shirt } from "./shirt.tsx";

/** Three in the stand jump up at a kick in the ring. Then the chick boxes along, and wins the cap of the bear. */
export function WatchMuayThai() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#e6e0f5" />
      <path d="M96 -90L76 -24H186V-50L160 -90Z" fill="#f6f2fd" />
      <path d="M108 -90H146L143 -83H111Z" fill="#6b7590" />
      <g fill="#cdc3e8">
        <circle cx="100" cy="-29" r="5.500" />
        <circle cx="113" cy="-28" r="5" />
        <circle cx="126" cy="-29" r="5.500" />
        <circle cx="140" cy="-28" r="5" />
        <circle cx="153" cy="-29" r="5.500" />
        <circle cx="167" cy="-28" r="5" />
        <circle cx="180" cy="-29" r="5.500" />
      </g>
      <g transform="translate(-13 0)">
        <path d="M86 -60H200M86 -49H200M86 -38H200" stroke="#ffffff" strokeWidth="1.600" />
        <path d="M86 -24V-64" stroke="#8a93a6" strokeWidth="2.400" />
        <rect x="83" y="-65" width="6" height="28" rx="2.200" fill="#d9663a" />
        <path d="M82 -25H200V0H82Z" fill="#4f78b8" />
        <path d="M82 -25H200V-21.500H82Z" fill="#dfe9f7" />
        <path d="M82 -21.500H200V-18.500H82Z" fill="#f4c23c" />
        <g transform="translate(43 5.400) scale(.98)">
          <Part is="fighter-shadow" at={[0, -30]}>
            <ellipse rx="13" ry="1.800" className="moving-shadow" />
          </Part>
          <Part is="rival-shadow" at={[0, -30]}>
            <ellipse rx="13" ry="1.800" className="moving-shadow" />
          </Part>
          <g transform="translate(166 -30) scale(-.6 .6)">
            <Body
              name="rival"
              coat="#e8dccb"
              bands="#3f6fb5"
              shade="#cdbda8"
              belly="#fbf4ea"
              shorts={["#3f5f8f", "#ffffff"]}
              head={<DogHead />}
              nearHand={<BoxingGlove colour="#3f6fb5" />}
              farHand={<BoxingGlove colour="#325a96" />}
              hand="none"
            />
          </g>
          <Part is="hit" at={[107, -51]}>
            <path
              d="M0 -8L2 -3L7 -5L4 0L9 3L3 3.500L3 9L-1 4.500L-6 7L-3.500 2L-9 -1L-3 -2.500Z"
              fill="#ffffff"
              stroke="#f4c23c"
              strokeWidth="1.200"
              strokeLinejoin="round"
            />
          </Part>
          <g transform="translate(0 -30) scale(.6)">
            <Body
              name="fighter"
              coat="#f0b368"
              bands="#d9543f"
              shade="#d9924a"
              belly="#fdf0d8"
              shorts={["#3f8f7a", "#f4c23c"]}
              head={<CatHead isStern />}
              nearHand={<BoxingGlove colour="#d9663a" />}
              farHand={<BoxingGlove colour="#b9522c" />}
              hand="none"
              tail={
                <path
                  d="M0 0C-12 4 -18 -2 -18 -12"
                  fill="none"
                  stroke="#d9924a"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              }
            />
          </g>
        </g>
      </g>
      <g transform="translate(-3 0) scale(.88)">
        <path d="M-20 -33H12V-22.800H35V-12.600H58V-2.500H82V0H-20Z" fill="#b6a9dc" />
        <path
          d="M-20 -33H12M12 -22.800H35M35 -12.600H58M58 -2.500H82"
          stroke="#d6cdf0"
          strokeWidth="2.400"
        />
        <g transform="translate(16 -22.800) scale(.6)">
          <Body
            name="mouse"
            coat="#b5b8c8"
            shade="#9a9db0"
            belly="#d9dbe6"
            worn={<Shirt colour="#e2725b" />}
            head={<MouseHead />}
            tail={
              <path
                d="M2 0C-8 4 -14 0 -16 -8"
                fill="none"
                stroke="#eebfc0"
                strokeWidth="3"
                strokeLinecap="round"
              />
            }
          />
        </g>
        <g transform="translate(62 -2.500) scale(.64)">
          <Body
            name="bear"
            coat="#a06a48"
            shade="#7d5238"
            belly="#c99872"
            worn={<Shirt colour="#5b9a80" />}
            head={
              <>
                <BearHead eyes={<Eyes at={[5, -3]} and={[16.5, -3]} />} />
                <Part is="cap-worn">
                  <Cap />
                </Part>
              </>
            }
          />
        </g>
        <g transform="translate(39 -12.600) scale(.64)">
          <Body
            name="chick"
            coat="#fbd65c"
            shade="#e8b534"
            belly="#fdeaa3"
            shoe="#ef8a34"
            worn={<Shirt colour="#8a6bb0" />}
            head={
              <>
                <ChickHead />
                <Part is="cap-won">
                  <Cap />
                </Part>
              </>
            }
            tail={<path d="M2 -6L-9 -10L-6 -3L-11 1L2 3Z" fill="#e8b534" />}
          />
        </g>
        <Part is="cap-flying">
          <g transform="scale(.49)">
            <Cap />
          </g>
        </Part>
      </g>
    </>
  );
}

const seated = {
  up: 0,
  lean: 4,
  head: 0,
  nearLeg: [-80, 80],
  farLeg: [-70, 70],
  nearArm: [-34, -40],
  farArm: [-44, -40],
} as const satisfies Stance;
const cheering = { nearArm: [140, -24], farArm: [-142, 12] } as const satisfies Stance;

const spectator = (x: number, late: number): readonly StanceKey[] => [
  [120 + late, {}],
  [300 + late, { lean: 14, head: -6 }, "out"],
  [600 + late, { lean: 10 }],
  [
    760 + late,
    { x: x + 3, up: 7, lean: -2, head: -4, nearLeg: [6, 2], farLeg: [-8, 4], ...cheering },
    "out",
  ],
  [900 + late, { up: 0 }, "in"],
  [1160 + late, { nearArm: [132, -36], farArm: [-134, 26] }],
  [1420 + late, { nearLeg: [-14, 30], farLeg: [-24, 32] }],
  [1580 + late, { up: 8, nearLeg: [6, 2], farLeg: [-8, 4], ...cheering }, "out"],
  [1720 + late, { up: 0 }, "in"],
];

const guard = { nearArm: [-24, -112], farArm: [-52, -88] } as const;
const kick = {
  lean: -30,
  head: 20,
  nearLeg: [-98, 4],
  farLeg: [10, -4],
  nearArm: [60, -20],
  farArm: [-40, -110],
  nearFoot: 60,
} as const;

export const watchMuayThaiActs: Acts = {
  ...bodyActs(
    "fighter",
    { ...guard, x: 92, lean: 4, nearLeg: [20, 6], farLeg: [-22, 18] },
    [
      [150, { x: 94, up: 2 }],
      [270, { x: 98, up: 0, lean: 12, nearArm: [-94, -4] }, "in"],
      [420, { nearArm: [-24, -112], lean: 0, x: 96 }],
      [
        500,
        {
          x: 100,
          lean: -12,
          head: 8,
          nearLeg: [-80, 96],
          farLeg: [6, 2],
          nearArm: [10, -80],
          nearFoot: 40,
        },
      ],
      [640, { x: 130, ...kick }, "in"],
      [880, { ...kick }],
      [1180, { ...guard, x: 100, lean: 4, head: 0, nearLeg: [20, 6], farLeg: [-22, 18] }],
      [1420, { up: 2 }],
      [1560, { x: 130, up: 0, ...kick }, "in"],
    ],
    [
      [280, { ...guard, x: 98, lean: 4, head: 0, nearLeg: [20, 6], farLeg: [-22, 18] }],
      [
        520,
        {
          x: 100,
          lean: -12,
          head: 8,
          nearLeg: [-80, 96],
          farLeg: [6, 2],
          nearArm: [10, -80],
          nearFoot: 40,
        },
      ],
      [660, { x: 130, ...kick }, "in"],
      [900, { ...kick }],
      [1180, { ...guard, x: 98, lean: 4, head: 0, nearLeg: [20, 6], farLeg: [-22, 18] }],
      [1420, { up: 2 }],
      [1560, { x: 130, up: 0, ...kick }, "in"],
    ],
  ),
  ...bodyActs(
    "rival",
    { ...guard, x: 92, lean: 4, nearLeg: [20, 6], farLeg: [-22, 18] },
    [
      [200, {}],
      [300, { lean: -10, x: 90 }, "out"],
      [560, { lean: 4, x: 92 }],
      [640, { nearLeg: [-40, 60], farLeg: [4, 2], lean: -4 }],
      [700, { x: 85, lean: -22, head: 12 }, "out"],
      [1120, { x: 92, lean: 4, head: 0, nearLeg: [20, 6], farLeg: [-22, 18] }],
      [1500, { nearLeg: [-40, 60], farLeg: [4, 2], lean: -4 }],
      [1600, { x: 85, lean: -22, head: 12 }, "out"],
    ],
    [
      [280, { x: 92, lean: 4, head: 0, nearLeg: [20, 6], farLeg: [-22, 18] }],
      [620, { nearLeg: [-40, 60], farLeg: [4, 2], lean: -4 }],
      [740, { x: 85, lean: -22, head: 12 }, "out"],
      [1100, { x: 92, lean: 4, head: 0, nearLeg: [20, 6], farLeg: [-22, 18] }],
      [1500, { nearLeg: [-40, 60], farLeg: [4, 2], lean: -4 }],
      [1600, { x: 85, lean: -22, head: 12 }, "out"],
    ],
  ),
  "fighter-shadow": { 0: { x: 55 }, 1: [[640, { x: 65 }]] },
  "rival-shadow": { 0: { x: 111 }, 1: [[700, { x: 114 }]] },
  hit: {
    0: { o: 0, sx: 0.2, sy: 0.2 },
    1: [
      [620, {}],
      [660, { o: 1, sx: 1, sy: 1 }, "out"],
      [840, { sx: 1.15, sy: 1.15 }],
      [940, { o: 0 }],
      [1540, { sx: 0.2, sy: 0.2 }],
      [1580, { o: 1, sx: 1, sy: 1 }, "out"],
    ],
    2: [
      [120, { o: 0 }],
      [640, { sx: 0.2, sy: 0.2 }],
      [680, { o: 1, sx: 1, sy: 1 }, "out"],
      [860, { sx: 1.15, sy: 1.15 }],
      [940, { o: 0 }],
      [1540, { sx: 0.2, sy: 0.2 }],
      [1580, { o: 1, sx: 1, sy: 1 }, "out"],
    ],
  },
  ...bodyActs("mouse", seated, spectator(0, 60), [
    [220, { ...seated, x: 0 }],
    [680, { lean: 9 }],
    [820, { lean: -6, up: 3, ...cheering }, "over"],
    [980, { up: 0 }],
    [1300, {}],
    [1420, { up: 3 }, "out"],
    [1540, { up: 0 }, "in"],
  ]),
  ...bodyActs("bear", seated, spectator(0, 0), [
    [240, { ...seated, x: 0 }],
    [880, { lean: 8 }],
    [1000, { lean: 18, head: 14, nearArm: [-60, -60] }, "out"],
    [1240, { lean: 4, head: 0, nearArm: [160, -40], farArm: [-34, -40] }],
    [1400, { head: -24 }],
    [1620, { head: -20 }],
  ]),
  ...bodyActs("chick", seated, spectator(0, 30), [
    [280, { ...guard, x: 3, up: 0, lean: 0, head: 0, nearLeg: [10, 2], farLeg: [-12, 6] }],
    [460, { lean: 14, farArm: [-94, -4] }, "in"],
    [660, { lean: -10, nearArm: [40, -110], farArm: [-52, -88] }],
    [900, { x: 9, lean: 26, head: -12, nearArm: [-104, -4], farLeg: [-30, 34] }, "in"],
    [1040, { lean: 28 }],
    [1260, { x: 3, lean: 0, head: -8, nearLeg: [6, 2], farLeg: [-8, 4], ...guard }],
    [1520, { ...cheering, up: 5, head: -6 }, "out"],
    [1660, { up: 0 }, "in"],
  ]),
  "cap-worn": {
    2: [
      [900, {}],
      [901, { o: 0 }],
    ],
  },
  "cap-flying": {
    0: { o: 0, x: 66, y: -36 },
    2: [
      [900, {}],
      [901, { o: 1 }],
      [1120, { x: 60, y: -72, r: 200 }, "out"],
      [1360, { x: 42, y: -55, r: 360 }, "in"],
      [1361, { o: 0 }],
    ],
  },
  "cap-won": {
    0: { o: 0 },
    2: [
      [1360, {}],
      [1361, { o: 1 }],
      [1420, { y: 3 }],
      [1520, { y: 0 }],
    ],
  },
};

function Cap() {
  return (
    <>
      <path d="M-18 -7C-18 -25 18 -25 18 -7Z" fill="#4f9ad0" />
      <path d="M4 -8H29" stroke="#2f6f9f" strokeWidth="4" strokeLinecap="round" />
      <circle cy="-20.500" r="2.400" fill="#2f6f9f" />
    </>
  );
}
