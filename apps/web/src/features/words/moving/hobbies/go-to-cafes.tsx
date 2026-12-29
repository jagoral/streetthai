import type { Acts } from "./acting.ts";
import { Body, bodyActs, type StanceKey } from "./body.tsx";
import { MouseHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** A mouse walks up to a café, sits down and drinks. Then the cup goes down, and the milk stays on its face. */
export function GoToCafes() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#dcecf3" />
      <path d="M40 -90H186V-10H40Z" fill="#f3d9c4" />
      <path d="M-20 -12H186V0H-20Z" fill="#c9c4d6" />
      <path d="M-20 -12H186V-10H-20Z" fill="#dcd8e6" />
      <path d="M118 -56H156V-10H118Z" fill="#7a4f38" />
      <path d="M122 -52H152V-26H122Z" fill="#fdf0c4" />
      <circle cx="150" cy="-20" r="1.800" fill="#f4c23c" />
      <path d="M50 -52H110V-24H50Z" fill="#7a4f38" />
      <path d="M53 -49H107V-27H53Z" fill="#fdf0c4" />
      <path d="M56 -30H104" stroke="#a5714a" strokeWidth="2.400" strokeLinecap="round" />
      <path d="M60 -32Q66 -41 72 -32ZM88 -32Q94 -38 100 -32Z" fill="#d98a4a" />
      <path d="M76 -32V-37H84V-32Z" fill="#f29aa6" />
      <circle cx="80" cy="-38.500" r="1.800" fill="#d9543f" />
      <path
        d="M44 -68H162V-55Q157 -49 150.200 -55Q143 -49 138.400 -55Q132 -49 126.600 -55Q120 -49 114.800 -55Q109 -49 103 -55Q97 -49 91.200 -55Q85 -49 79.400 -55Q73 -49 67.600 -55Q62 -49 55.800 -55Q50 -49 44 -55Z"
        fill="#3f8f7a"
      />
      <path
        d="M55.800 -68H67.600V-55Q62 -49 55.800 -55ZM79.400 -68H91.200V-55Q85 -49 79.400 -55ZM103 -68H114.800V-55Q109 -49 103 -55ZM126.600 -68H138.400V-55Q132 -49 126.600 -55ZM150.200 -68H162V-55Q157 -49 150.200 -55Z"
        fill="#ffffff"
      />
      <path d="M86 -86H120V-69H86Z" fill="#7a4f38" />
      <path d="M95 -83H109V-79Q109 -73.500 102 -73.500T95 -79Z" fill="#ffffff" />
      <path
        d="M109 -82Q114 -82 113 -78.500T108 -77"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.800"
      />
      <ellipse cx="72" cy="-4" rx="42" ry="2.800" className="moving-shadow" />
      <path
        d="M42 -20H60M44 -20V-4M58 -20V-4M42 -20V-40"
        stroke="#5f6a83"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g transform="translate(0 -4) scale(.72)">
        <Body
          name="mouse"
          coat="#b5b8c8"
          shade="#9a9db0"
          belly="#e8e9f0"
          shorts={["#5d7fb8", "#ffffff"]}
          head={
            <>
              <MouseHead />
              <Part is="milk" at={[14, 8.5]}>
                <path
                  d="M-9 1C-11 -4 -4 -6 0 -3C4 -6 11 -4 9 1C6 4 3 1 0 1S-6 4 -9 1Z"
                  fill="#ffffff"
                  stroke="#d9dbe6"
                  strokeWidth=".8"
                />
              </Part>
              <Part is="glad" at={[7, -3]}>
                <path d="M-9 -5H9V5H-9Z" fill="#b5b8c8" />
                <path
                  d="M-8 1Q-5 -3.500 -2 1M2.500 1Q5.500 -3.500 8.500 1"
                  fill="none"
                  stroke="#33201c"
                  strokeWidth="1.900"
                  strokeLinecap="round"
                />
              </Part>
            </>
          }
          tail={
            <path
              d="M0 2C-10 6 -18 2 -20 -6"
              fill="none"
              stroke="#d9a5a8"
              strokeWidth="2.800"
              strokeLinecap="round"
            />
          }
          nearHand={
            <Part is="cup-held">
              <g transform="rotate(100)">
                <Cup />
              </g>
            </Part>
          }
        />
      </g>
      <path d="M74 -27H108" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      <path d="M91 -26V-6M82 -4H100" stroke="#5f6a83" strokeWidth="3" strokeLinecap="round" />
      <Part is="cup" at={[86, -33.5]}>
        <g transform="scale(.95)">
          <Cup />
        </g>
        <Part is="steam" at={[0, -8]}>
          <path
            d="M-3 0Q-6 -4 -3 -8T-3 -15M4 0Q1 -4 4 -8T4 -15"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.400"
            strokeLinecap="round"
          />
        </Part>
      </Part>
      <path d="M95 -29.500H106L104.500 -33Q100 -38 96.500 -33Z" fill="#d98a4a" />
    </>
  );
}

const seated = { x: 72, up: 3.5, lean: 0, nearLeg: [-84, 82], farLeg: [-78, 76] } as const;

export const goToCafesActs: Acts = {
  ...bodyActs(
    "mouse",
    { x: 14, nearLeg: [6, 0], farLeg: [-10, 2] },
    [
      ...steps(2, 320, 14, 62),
      [
        640,
        {
          x: 62,
          lean: 4,
          nearLeg: [-10, 4],
          farLeg: [6, 4],
          nearArm: [10, -10],
          farArm: [-10, -20],
        },
      ],
      [860, { ...seated, nearArm: [-20, -30], farArm: [-40, -40] }],
      [1040, { lean: 6, nearArm: [-64, -14] }, "out"],
      [1060, {}],
      [1340, { lean: -4, head: -4, nearArm: [-52, -92] }],
      [1500, { lean: -8, head: -12 }],
      [1800, { lean: -8, head: -12 }],
    ],
    [
      [260, { head: -18 }],
      [560, { lean: 0, head: 0, nearArm: [-52, -88] }],
      [800, { lean: 5, nearArm: [-64, -14] }],
      [820, {}],
      [1050, { lean: 0, head: 6, nearArm: [-10, -50] }],
      [1300, { head: -6 }],
      [1550, { head: 5 }],
      [1800, { head: 0 }],
    ],
  ),
  cup: {
    1: [
      [1049, {}],
      [1050, { o: 0 }],
    ],
    2: [
      [809, {}],
      [810, { o: 1 }],
    ],
  },
  "cup-held": {
    0: { o: 0 },
    1: [
      [1049, {}],
      [1050, { o: 1 }],
      [1340, { r: 42 }],
      [1500, { r: 28 }],
      [1800, { r: 24 }],
    ],
    2: [
      [260, { r: 10 }],
      [560, { r: 42 }],
      [800, { r: 0 }],
      [809, {}],
      [810, { o: 0 }],
    ],
  },
  steam: {
    1: [
      [260, { y: -2, sy: 1.15 }],
      [520, { y: 0, sy: 0.9 }],
      [780, { y: -2, sy: 1.15 }],
      [1040, { y: 0, sy: 1 }],
    ],
    2: [
      [810, {}],
      [1200, { y: -2, sy: 1.15 }],
      [1800, { y: 0, sy: 1 }],
    ],
  },
  milk: {
    0: { o: 0 },
    1: [
      [1500, {}],
      [1501, { o: 1 }],
    ],
    2: [
      [900, {}],
      [1050, { sx: 1.35, sy: 1.35 }, "over"],
    ],
  },
  glad: {
    0: { o: 0 },
    1: [
      [1400, {}],
      [1440, { o: 1 }],
    ],
    2: [
      [620, {}],
      [660, { o: 0 }],
      [1500, {}],
      [1540, { o: 1 }],
    ],
  },
};

function Cup() {
  return (
    <>
      <path d="M7 -4Q13 -5 12 -.500T5 2.500" fill="none" stroke="#e2584a" strokeWidth="2.200" />
      <path d="M-8 -6H8V-1Q8 5 2 5H-2Q-8 5 -8 -1Z" fill="#e2584a" />
      <path d="M-8 -6H8" stroke="#ffffff" strokeWidth="2.600" strokeLinecap="round" />
    </>
  );
}

function steps(count: number, every: number, from: number, to: number): StanceKey[] {
  const x = (at: number) => from + ((to - from) * at) / (count * every);
  return Array.from({ length: count }, (_, turn): StanceKey[] => {
    const at = turn * every;
    return [
      [
        at,
        {
          x: x(at),
          lean: 4,
          nearLeg: [-28, 6],
          farLeg: [24, 10],
          nearArm: [26, -20],
          farArm: [-26, -20],
          nearFoot: -6,
          farFoot: 14,
        },
        "linear",
      ],
      [
        at + every / 2,
        {
          x: x(at + every / 2),
          lean: 4,
          nearLeg: [24, 10],
          farLeg: [-28, 6],
          nearArm: [-26, -20],
          farArm: [20, -20],
          nearFoot: 14,
          farFoot: -6,
        },
        "linear",
      ],
    ];
  }).flat();
}
