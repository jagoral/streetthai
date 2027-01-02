import type { Acts } from "./acting.ts";
import { Body, bodyActs, type StanceKey } from "./body.tsx";
import { ChickHead, DogHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** A dog climbs a mountain with a pack and a stick. At the top the pack opens, and somebody has had an easy day. */
export function Hike() {
  return (
    <>
      <path d="M-70 -90H236V0H-70Z" fill="#cfe9f6" />
      <circle cx="34" cy="-66" r="9" fill="#fbd04e" />
      <Part is="far">
        <path d="M-30 0V-34L10 -62L34 -44L70 -78L112 -40L140 -58L200 -22V0Z" fill="#a9c3e0" />
        <path
          d="M58 -66.500L70 -78L83 -66L77 -68L71 -63L65 -68ZM1 -55.700L10 -62L18 -56L13 -57L9 -53L6 -56.500Z"
          fill="#ffffff"
        />
      </Part>
      <Part is="near">
        <path d="M-70 0V-26H-40Q0 -44 40 -30T120 -34T210 -30H250V0Z" fill="#8fc48a" />
        <g fill="#5b9d6a">
          <path d="M20 -34L28 -54L36 -34ZM34 -33L40 -47L46 -33ZM132 -32L140 -52L148 -32Z" />
        </g>
      </Part>
      <g transform="translate(0 7)">
        <path d="M-60 26L186 -58H260V40H-60Z" fill="#b98a5e" />
        <path d="M-60 26L186 -58H260V-50H187L-60 34Z" fill="#6fae62" />
        <path
          d="M10 22L22 14L34 18L30 28ZM86 2L100 -8L112 -2L104 10ZM150 -16L160 -26L172 -20L166 -8Z"
          fill="#a3774d"
        />
        <path
          d="M128 -39V-52M128 -52H142L146 -48.500L142 -45H128"
          fill="#f4c23c"
          stroke="#a5714a"
          strokeWidth="2.600"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M66 -17Q64 -23 60 -23M66 -17Q67 -24 71 -25M66 -17V-26"
          fill="none"
          stroke="#4f8f4a"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <Part is="hiker">
        <g transform="scale(.62)">
          <Body
            name="dog"
            coat="#e8dccb"
            shade="#cdbda8"
            belly="#fbf4ea"
            shorts={["#5b7a52", "#466140"]}
            shoe="#8a4b32"
            head={
              <>
                <DogHead />
                <path
                  d="M-20 -8Q0 -17 22 -7L20 -11Q14 -13 13 -14Q12 -25 0 -25T-12 -14Q-13 -12 -19 -11Z"
                  fill="#c9834a"
                />
                <path
                  d="M-12.500 -14Q0 -20 13.500 -13.500"
                  fill="none"
                  stroke="#8a4b32"
                  strokeWidth="2.600"
                />
              </>
            }
            behind={
              <>
                <Part is="friend" at={[-23, -30]}>
                  <g transform="scale(.62)">
                    <ChickHead />
                  </g>
                  <path
                    d="M-9 3L-12 9M9 3L12 9"
                    stroke="#e8b534"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </Part>
                <path
                  d="M-32 -26Q-32 -32 -26 -32H-14Q-8 -32 -8 -26V2H-26Q-32 2 -32 -4Z"
                  fill="#d9663a"
                />
                <rect x="-30" y="-14" width="15" height="12" rx="3" fill="#b9522c" />
                <path d="M-33 5H-9" stroke="#3f6fb5" strokeWidth="7" strokeLinecap="round" />
                <Part is="flap" at={[-32, -28]}>
                  <path d="M0 -2Q0 -8 7 -8H20Q26 -8 26 -2V4H0Z" fill="#b9522c" />
                  <rect x="10" y="0" width="5" height="7" rx="1.500" fill="#f4c23c" />
                </Part>
              </>
            }
            worn={
              <path
                d="M-7 -25Q3 -20 -4 -6"
                fill="none"
                stroke="#b9522c"
                strokeWidth="3"
                strokeLinecap="round"
              />
            }
            farHand={
              <g transform="rotate(62)">
                <path d="M0 -13V34" stroke="#7a4f30" strokeWidth="3" strokeLinecap="round" />
              </g>
            }
            tail={
              <Part is="wag">
                <path
                  d="M0 0C-10 0 -14 -6 -13 -13"
                  fill="none"
                  stroke="#cdbda8"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </Part>
            }
          />
        </g>
      </Part>
    </>
  );
}

export const hikeActs: Acts = {
  ...bodyActs(
    "dog",
    {
      x: 0,
      lean: 10,
      nearLeg: [-20, 20],
      farLeg: [18, 6],
      nearArm: [10, -40],
      farArm: [-50, -14],
      nearFoot: -18,
      farFoot: -10,
    },
    [
      ...uphillSteps(2, 820),
      [
        1700,
        {
          lean: 12,
          head: -10,
          nearLeg: [-52, 48],
          farLeg: [22, 8],
          nearArm: [24, -50],
          farArm: [-66, -14],
          nearFoot: -18,
          farFoot: 10,
        },
      ],
    ],
    [
      [260, { lean: 10, nearLeg: [22, 10], farLeg: [-50, 44], nearFoot: 10, farFoot: -18 }],
      [
        560,
        {
          lean: 2,
          head: -4,
          nearLeg: [-26, 26],
          farLeg: [10, 2],
          nearArm: [10, -20],
          farArm: [-56, -14],
          nearFoot: -18,
          farFoot: -18,
        },
      ],
      [1150, { lean: 2, head: -4, nearFoot: -18, farFoot: -18 }],
      [1350, { lean: 0, head: -22, nearFoot: -18, farFoot: -18 }],
      [1900, { lean: -2, head: -20, nearFoot: -18, farFoot: -18 }],
    ],
  ),
  hiker: {
    0: { x: 42, y: -2 },
    1: [
      [60, {}],
      [1700, { x: 88, y: -18.5 }, "linear"],
    ],
    2: [[560, { x: 100, y: -22.5 }]],
  },
  far: { 1: [[1700, { x: -8 }, "linear"]], 2: [[560, { x: -10 }]] },
  near: { 1: [[1700, { x: -16, y: 4 }, "linear"]], 2: [[560, { x: -20, y: 5 }]] },
  wag: {
    1: [
      [400, { r: 14 }],
      [800, { r: -10 }],
      [1200, { r: 14 }],
      [1700, { r: 0 }],
    ],
    2: [
      [1300, {}],
      [1400, { r: 22 }],
      [1500, { r: -16 }],
      [1600, { r: 22 }],
      [1700, { r: -16 }],
      [1900, { r: 0 }],
    ],
  },
  flap: {
    1: [
      [470, { r: -4 }],
      [880, { r: 0 }],
      [1290, { r: -4 }],
      [1700, { r: 0 }],
    ],
    2: [
      [640, {}],
      [700, { r: -10 }],
      [780, { r: 4 }],
      [860, { r: -10 }],
      [960, { r: 0 }],
      [1100, { r: -128 }, "over"],
    ],
  },
  friend: {
    0: { y: 14, sy: 0.8 },
    1: [],
    2: [
      [1000, {}],
      [1240, { y: -20, sy: 1.08 }, "out"],
      [1380, { y: -15, sy: 1 }],
      [1600, { r: 8 }],
      [1900, { r: -4 }],
    ],
  },
};

function uphillSteps(count: number, every: number): StanceKey[] {
  return Array.from({ length: count }, (_, turn): StanceKey[] => {
    const from = 60 + turn * every;
    return [
      [
        from,
        {
          lean: 14,
          head: -6,
          nearLeg: [-62, 58],
          farLeg: [22, 10],
          nearArm: [34, -50],
          farArm: [-66, -14],
          nearFoot: -18,
          farFoot: 10,
        },
      ],
      [
        from + every / 4,
        {
          lean: 18,
          nearLeg: [-34, 22],
          farLeg: [34, 14],
          nearArm: [10, -50],
          farArm: [-34, -14],
          nearFoot: -18,
          farFoot: 20,
        },
      ],
      [
        from + every / 2,
        {
          lean: 14,
          nearLeg: [22, 10],
          farLeg: [-62, 58],
          nearArm: [-34, -50],
          farArm: [-20, -30],
          nearFoot: 10,
          farFoot: -18,
        },
      ],
      [
        from + (every * 3) / 4,
        {
          lean: 18,
          nearLeg: [34, 14],
          farLeg: [-34, 22],
          nearArm: [-10, -50],
          farArm: [-54, -30],
          nearFoot: 20,
          farFoot: -18,
        },
      ],
    ];
  }).flat();
}
