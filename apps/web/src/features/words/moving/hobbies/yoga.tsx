import type { Acts } from "./acting.ts";
import { Body, bodyActs } from "./body.tsx";
import { BearHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** A bear and a flamingo stand on one leg. Then the bear loses its balance, hops along and holds on to the flamingo, which has not noticed. */
export function Yoga() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#e2f1ea" />
      <circle cx="102" cy="-52" r="30" fill="#fdf3d0" />
      <path d="M-20 -26Q10 -40 44 -30T110 -32T186 -30V0H-20Z" fill="#b8dcc2" />
      <path d="M-20 -18H186V0H-20Z" fill="#9ccfac" />
      <path d="M22 -10H94L102 -1H16Z" fill="#8a6bb0" />
      <path d="M22 -10H94L95.500 -8.500H21Z" fill="#a68bc8" />
      <path d="M112 -10H156L164 -1H108Z" fill="#e2805a" />
      <path d="M112 -10H156L157.500 -8.500H111.500Z" fill="#eea07f" />
      <Part is="bear-shadow" at={[58, -5]}>
        <ellipse rx="13" ry="2.200" className="moving-shadow" />
      </Part>
      <g transform="translate(0 -5) scale(.88)">
        <Body
          name="bear"
          coat="#a06a48"
          shade="#8f5d3f"
          belly="#d9ae8a"
          head={
            <>
              <BearHead
                eyes={
                  <>
                    <Part is="bear-calm" at={[9, -3]}>
                      <path
                        d="M-10 0Q-6.500 -4 -3 0M3 0Q6 -4 9 0"
                        fill="none"
                        stroke="#33201c"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </Part>
                    <Part is="bear-eyes" at={[9, -3]}>
                      <circle cx="-6.500" r="2.900" fill="#33201c" />
                      <circle cx="6" r="2.900" fill="#33201c" />
                      <circle cx="-5.600" cy="-1.200" r="1" fill="#ffffff" />
                      <circle cx="6.900" cy="-1.200" r="1" fill="#ffffff" />
                    </Part>
                  </>
                }
              />
            </>
          }
        />
      </g>
      <ellipse cx="134" cy="-5" rx="11" ry="2" className="moving-shadow" />
      <Part is="flamingo" at={[134, -5]}>
        <path
          d="M0 -31V-1H6"
          fill="none"
          stroke="#d9705c"
          strokeWidth="2.600"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Part is="flamingo-leg" at={[-3, -31]}>
          <path d="M0 0V15" stroke="#c4604e" strokeWidth="2.600" strokeLinecap="round" />
          <Part is="flamingo-shin" at={[0, 15]}>
            <path
              d="M0 0V15H6"
              fill="none"
              stroke="#c4604e"
              strokeWidth="2.600"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Part>
        </Part>
        <path
          d="M-20 -39C-15 -50 4 -52 12 -42C14 -33 6 -27 -4 -28C-12 -29 -14 -34 -20 -39Z"
          fill="#f29a9c"
        />
        <Part is="flamingo-wing" at={[-1, -43]}>
          <path d="M4 0C-4 -5 -14 0 -20 7C-10 12 2 11 6 5Z" fill="#e27a80" />
        </Part>
        <Part is="flamingo-neck" at={[9, -41]}>
          <path
            d="M-1 1C10 -3 9 -11 3 -15C-3 -19 -1 -28 6 -28"
            fill="none"
            stroke="#f29a9c"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="7" cy="-28" r="5.800" fill="#f29a9c" />
          <path d="M11 -31C17 -31 19 -27 17 -22C15 -24 13 -25 10.500 -25Z" fill="#fdf0d8" />
          <path
            d="M17.800 -26C18.500 -24 18 -23 17 -22C16 -23.500 15 -24.300 14 -24.800Z"
            fill="#33201c"
          />
          <path
            d="M5.500 -28.500Q7.500 -31 9.500 -28.500"
            fill="none"
            stroke="#33201c"
            strokeWidth="1.500"
            strokeLinecap="round"
          />
        </Part>
      </Part>
    </>
  );
}

const together = { nearArm: [118, 0], farArm: [-118, 0] } as const;

export const yogaActs: Acts = {
  ...bodyActs(
    "bear",
    { x: 66, nearArm: [10, -10], farArm: [-14, -10], nearLeg: [4, 0], farLeg: [-6, 2] },
    [
      [180, { nearLeg: [6, 8], farLeg: [-8, 10] }],
      [
        620,
        {
          lean: -3,
          nearLeg: [-64, 122],
          farLeg: [-8, 15],
          nearFoot: -20,
          nearArm: [80, 10],
          farArm: [-80, -10],
        },
        "out",
      ],
      [1000, { lean: 0, nearFoot: -20, ...together }],
      [1250, { lean: 3, head: 3, nearFoot: -20 }],
      [1500, { lean: -2, head: -2, nearFoot: -20 }],
      [1750, { lean: 0, head: 0, nearFoot: -20 }],
    ],
    [
      [200, { lean: 7, nearFoot: -20 }],
      [420, { lean: -9, nearFoot: -20, nearArm: [100, 10], farArm: [-80, -10] }],
      [640, { lean: 12, nearFoot: -20, nearArm: [60, 10], farArm: [-120, -10] }],
      [780, { lean: 16, nearFoot: -20, farLeg: [-22, 42] }],
      [900, { x: 82, up: 9, nearFoot: -20, farLeg: [4, 6] }, "out"],
      [1020, { x: 92, up: 0, lean: 20, nearFoot: -20, farLeg: [-20, 38] }, "in"],
      [1140, { x: 98, up: 9, nearFoot: -20, farLeg: [4, 6] }, "out"],
      [
        1280,
        {
          x: 104,
          up: 0,
          lean: 16,
          nearFoot: -20,
          farLeg: [-14, 28],
          farArm: [-112, 0],
          nearArm: [100, 10],
        },
        "in",
      ],
      [1480, { lean: 8, head: 4, nearFoot: -20, farLeg: [-8, 15], nearArm: [76, 10] }],
      [1900, { lean: 6, head: -4, nearFoot: -20 }],
    ],
  ),
  "bear-calm": {
    0: { o: 0 },
    1: [
      [700, {}],
      [760, { o: 1 }],
    ],
    2: [
      [180, {}],
      [220, { o: 0 }],
      [1540, {}],
      [1580, { o: 1 }],
    ],
  },
  "bear-eyes": {
    1: [
      [700, {}],
      [760, { o: 0 }],
    ],
    2: [
      [180, {}],
      [220, { o: 1 }],
      [1540, {}],
      [1580, { o: 0 }],
    ],
  },
  "bear-shadow": {
    1: [],
    2: [
      [780, {}],
      [1280, { x: 33 }],
    ],
  },
  flamingo: {
    1: [
      [1000, {}],
      [1400, { r: -1.5 }],
      [1750, { r: 0 }],
    ],
    2: [
      [1000, {}],
      [1280, {}],
      [1400, { r: 4 }, "out"],
      [1900, { r: 2 }],
    ],
  },
  "flamingo-leg": {
    1: [
      [160, {}],
      [520, { r: -46 }, "over"],
    ],
  },
  "flamingo-shin": {
    1: [
      [160, {}],
      [520, { r: 130 }, "over"],
    ],
  },
  "flamingo-wing": {
    1: [
      [200, {}],
      [420, { r: 22 }],
      [700, { r: 0 }],
    ],
    2: [
      [1160, {}],
      [1240, { r: 14 }],
      [1400, { r: 0 }],
    ],
  },
  "flamingo-neck": {
    1: [
      [1000, {}],
      [1400, { r: 3 }],
      [1750, { r: 0 }],
    ],
    2: [
      [1100, {}],
      [1500, { r: -6 }],
      [1900, { r: -4 }],
    ],
  },
};
