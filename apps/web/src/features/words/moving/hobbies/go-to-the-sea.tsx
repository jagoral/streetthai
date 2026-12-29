import type { Acts } from "./acting.ts";
import { Body, bodyActs, type StanceKey } from "./body.tsx";
import { TortoiseHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** A tortoise comes to the sea, plants its sunshade and lies down by the water. Then a wave picks it up: its shell is the boat and the sunshade the sail. */
export function GoToTheSea() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#c9ebf9" />
      <circle cx="140" cy="-68" r="10" fill="#fbd04e" />
      <path
        d="M140 -83V-86M140 -53V-50M125 -68H122M155 -68H158M129.500 -78.500L127.500 -80.500M150.500 -78.500L152.500 -80.500M129.500 -57.500L127.500 -55.500M150.500 -57.500L152.500 -55.500"
        stroke="#fbd04e"
        strokeWidth="2.600"
        strokeLinecap="round"
      />
      <path d="M-20 -40H186V0H-20Z" fill="#4fb3d6" />
      <path d="M-20 -40H186V-34H-20Z" fill="#7bcbe4" />
      <path
        d="M104 -29H118M134 -24H150M118 -18H128M150 -34H160"
        stroke="#a6e0f0"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <path d="M-20 -46H30Q62 -38 84 -20T128 4H-20Z" fill="#f7e3ae" />
      <path d="M-20 -46H30Q44 -42 56 -36Q30 -34 -20 -36Z" fill="#fbeec8" />
      <path
        d="M8 -38Q14 -62 5 -86"
        fill="none"
        stroke="#a5714a"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M5 -84Q-12 -94 -20 -76Q-6 -82 5 -84Q8 -70 24 -66Q18 -78 5 -84Q20 -94 32 -80Q18 -84 5 -84Q-2 -74 -12 -66Q-10 -78 5 -84Z"
        fill="#5aa35c"
      />
      <path
        d="M22 -15L24 -11L28.500 -10.500L25 -7.500L26 -3L22 -5.500L18 -3L19 -7.500L15.500 -10.500L20 -11Z"
        fill="#f08a6a"
      />
      <Part is="foam">
        <path
          d="M54 -38Q70.800 -30.800 84 -20Q106 -2 128 4"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </Part>
      <Part is="wave-back">
        <path d="M40 6Q50 -20 74 -17Q96 -14 110 -18T146 -17T200 -18V10H40Z" fill="#7bcbe4" />
      </Part>
      <Part is="shadow" at={[0, -9]}>
        <ellipse rx="15" ry="2.400" className="moving-shadow" />
      </Part>
      <Part is="sunshade">
        <g transform="scale(.66)">
          <path d="M0 24V-52" stroke="#a5714a" strokeWidth="3.200" strokeLinecap="round" />
          <path
            d="M-34 -36C-32 -62 32 -62 34 -36Q28 -41 22.700 -36Q17 -41 11.300 -36Q6 -41 0 -36Q-6 -41 -11.300 -36Q-17 -41 -22.700 -36Q-28 -41 -34 -36Z"
            fill="#e2584a"
          />
          <path
            d="M-11.300 -36C-12 -48 -6 -55 0 -55.500C6 -55 12 -48 11.300 -36Q6 -41 0 -36Q-6 -41 -11.300 -36ZM-34 -36C-32 -48 -22 -54 -12 -55C-20 -50 -23 -44 -22.700 -36Q-28 -41 -34 -36ZM34 -36C32 -48 22 -54 12 -55C20 -50 23 -44 22.700 -36Q28 -41 34 -36Z"
            fill="#ffffff"
          />
        </g>
      </Part>
      <Part is="walker">
        <g transform="scale(.66)">
          <Body
            name="tortoise"
            coat="#c9c27a"
            shade="#aea55e"
            belly="#e6e0ad"
            shorts={["#3f8fc0", "#ffffff"]}
            behind={
              <>
                <path d="M3 -31C-24 -37 -31 -12 -18 5C-10 10 0 6 3 2Z" fill="#5f7a40" />
                <path d="M1 -28C-18 -32 -24 -12 -15 1C-8 5 -2 2 1 0Z" fill="#7f9d5a" />
                <path d="M-9 -23L-3 -16L-6 -7L-14 -8L-17 -17Z" fill="#9ab872" />
              </>
            }
            head={
              <>
                <TortoiseHead />
                <path d="M-15 -5L18 -5" stroke="#33201c" strokeWidth="2" />
                <path
                  d="M-3 -7H8Q9 2 3 2T-3 -7ZM10 -7H19Q20 1.500 15 1.500T10 -7Z"
                  fill="#33201c"
                />
                <path
                  d="M-1 -5L2 -5M12 -5L14 -5"
                  stroke="#7f8aa3"
                  strokeWidth="1.400"
                  strokeLinecap="round"
                />
              </>
            }
          />
        </g>
      </Part>
      <Part is="wave">
        <path d="M30 8Q40 -14 58 -10T94 -10T130 -10T166 -10T202 -10V10H30Z" fill="#4fb3d6" />
        <path
          d="M32 3Q42 -14 58 -10T94 -10T130 -10T166 -10T202 -10"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.600"
          strokeLinecap="round"
        />
      </Part>
    </>
  );
}

const hold = { nearArm: [24, -40], farArm: [-52, -52] } as const;

const lying = {
  nearArm: [60, -170],
  farArm: [40, -150],
  nearLeg: [-104, 34],
  farLeg: [-92, 22],
} as const;

export const goToTheSeaActs: Acts = {
  ...bodyActs(
    "tortoise",
    { ...hold, x: 0 },
    [
      ...steps(2, 380),
      [
        800,
        {
          lean: 0,
          head: 4,
          nearLeg: [6, 0],
          farLeg: [-12, 2],
          nearArm: [20, -30],
          farArm: [-60, -30],
        },
      ],
      [930, { lean: 12, head: 8, farArm: [-40, -20], nearLeg: [-10, 30], farLeg: [-24, 30] }],
      [
        1080,
        {
          up: 9,
          lean: -20,
          head: 10,
          nearLeg: [-50, 40],
          farLeg: [-40, 40],
          nearArm: [60, -60],
          farArm: [-90, -20],
        },
        "out",
      ],
      [1300, { up: 0, lean: -72, head: 44, ...lying }, "in"],
      [1390, { up: 3, lean: -66 }, "out"],
      [1500, { up: 0, lean: -72 }],
      [1760, { nearLeg: [-108, 60] }],
    ],
    [
      [400, { head: 50 }],
      [700, { up: 5, lean: -66, head: 40, ...lying }, "out"],
      [1000, { up: 1, lean: -76, head: 46 }],
      [1300, { up: 6, lean: -69, head: 42 }],
      [1600, { up: 2, lean: -75, head: 46 }],
      [2000, { up: 4, lean: -71, head: 42 }],
    ],
  ),
  walker: {
    0: { x: 26, y: -9 },
    1: [
      [40, {}],
      [800, { x: 66 }, "linear"],
      [1080, { x: 70 }],
      [1300, { x: 62, y: -9 }, "in"],
    ],
    2: [
      [400, {}],
      [700, { x: 84, y: -10 }, "out"],
      [2000, { x: 122, y: -8 }],
    ],
  },
  shadow: {
    0: { x: 26 },
    1: [
      [40, {}],
      [800, { x: 66 }, "linear"],
      [1080, { x: 70 }],
      [1300, { x: 61, sx: 1.5 }],
    ],
    2: [
      [400, {}],
      [500, { o: 0 }],
    ],
  },
  sunshade: {
    0: { x: 39, y: -41, r: 3 },
    1: [
      [40, {}],
      [230, { x: 48, y: -42.5, r: 0 }],
      [420, { x: 58, y: -41, r: 5 }],
      [610, { x: 68, y: -42.5, r: 0 }],
      [800, { x: 78, y: -44, r: 3 }],
      [930, { x: 44, y: -20, r: -6 }, "in"],
      [1010, { r: 4 }],
      [1100, { r: -3 }],
      [1200, { r: 0 }],
    ],
    2: [
      [400, {}],
      [700, { x: 66, y: -34, r: -8 }, "out"],
      [1000, { x: 75, y: -30, r: 6 }],
      [1300, { x: 85, y: -33, r: -2 }],
      [1600, { x: 94, y: -30, r: 7 }],
      [2000, { x: 104, y: -32, r: 4 }],
    ],
  },
  foam: {
    1: [
      [500, { x: -4, y: 1 }],
      [1000, { x: 3, y: -1 }],
      [1640, { x: 0, y: 0 }],
    ],
    2: [
      [300, { x: 4 }],
      [500, { o: 0 }],
    ],
  },
  "wave-back": {
    0: { x: 150, y: 8 },
    1: [],
    2: [
      [600, { x: 0, y: -4 }, "out"],
      [1200, { x: -14, y: 0 }],
      [2000, { x: -4, y: -2 }],
    ],
  },
  wave: {
    0: { x: 150, y: 12 },
    1: [
      [900, {}],
      [1560, { x: 62, y: 5 }, "out"],
      [1760, { x: 70, y: 7 }],
    ],
    2: [
      [180, { x: 78 }],
      [680, { x: -6, y: -2 }, "out"],
      [1300, { x: 10, y: 1 }],
      [2000, { x: -8, y: 0 }],
    ],
  },
};

function steps(count: number, every: number): StanceKey[] {
  return Array.from({ length: count }, (_, turn): StanceKey[] => {
    const from = 40 + turn * every;
    return [
      [
        from,
        {
          lean: 4,
          head: -3,
          nearLeg: [-28, 6],
          farLeg: [24, 10],
          nearArm: [34, -30],
          farArm: [-52, -52],
          nearFoot: -6,
          farFoot: 14,
        },
      ],
      [from + every / 4, { lean: 2, nearLeg: [-4, 4], farLeg: [-4, 40], nearFoot: 0, farFoot: 20 }],
      [
        from + every / 2,
        {
          lean: 4,
          nearLeg: [24, 10],
          farLeg: [-28, 6],
          nearArm: [-6, -40],
          nearFoot: 14,
          farFoot: -6,
        },
      ],
      [
        from + (every * 3) / 4,
        { lean: 2, nearLeg: [-4, 40], farLeg: [-4, 4], nearFoot: 20, farFoot: 0 },
      ],
    ];
  }).flat();
}
