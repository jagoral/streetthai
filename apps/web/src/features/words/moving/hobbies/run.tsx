import type { Acts } from "./acting.ts";
import { Body, bodyActs } from "./body.tsx";
import { RabbitHead, TortoiseHead } from "./heads.tsx";
import { Part } from "./part.tsx";
import { RabbitEars } from "./rabbit-ears.tsx";
import { runs } from "./running.ts";

/** A rabbit runs through the park. Then a tortoise overtakes it. */
export function Run() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#cfe9f6" />
      <Part is="hills">
        <path d="M-30 -20V-36Q0 -52 30 -38T96 -40T160 -38T226 -40T292 -38V-20Z" fill="#b4dcae" />
      </Part>
      <Part is="trees">
        {trees.map((x, index) => (
          <g key={x} transform={`translate(${x} -21)`}>
            <path d="M0 0V-20" stroke="#a5714a" strokeWidth="4.500" strokeLinecap="round" />
            {index % 2 === 0 ? (
              <>
                <circle cy="-32" r="14" fill="#6fae62" />
                <circle cx="-5" cy="-36" r="6" fill="#86c178" />
              </>
            ) : (
              <>
                <path d="M0 -58L15 -14H-15Z" fill="#5b9d6a" />
                <path d="M0 -58L5 -14H-15Z" fill="#72b07c" />
              </>
            )}
          </g>
        ))}
      </Part>
      <path d="M-20 -22H186V0H-20Z" fill="#e59a78" />
      <path d="M-20 -22H186V-19.500H-20Z" fill="#8fca7c" />
      <Part is="track">
        <path d="M-20 -7.500H420" stroke="#ffffff" strokeWidth="2" strokeDasharray="22 14" />
      </Part>
      <Part is="wind">
        <path
          d="M22 -52H42M12 -38H36M24 -25H42"
          stroke="#ffffff"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
      </Part>
      <Part is="rabbit-shadow" at={[0, -12]}>
        <ellipse rx="17" ry="2.600" className="moving-shadow" />
      </Part>
      <g transform="translate(3 -12) scale(.74)">
        <Body
          name="rabbit"
          coat="#f4efec"
          shade="#d8cfd0"
          belly="#ffffff"
          shorts={["#3f6fb5", "#ffffff"]}
          shoe="#d9543f"
          head={
            <>
              <RabbitEars />
              <RabbitHead />
              <path
                d="M-17.500 -7Q0 -14 17.500 -6.500L17 -11.500Q0 -19 -15.500 -11.500Z"
                fill="#d9543f"
              />
              <Part is="puff" at={[13, 9]}>
                <ellipse rx="3" ry="4" fill="#8e3b3f" />
                <path d="M-2 1H2.500V5Q0 8 -2 5Z" fill="#e5806f" />
              </Part>
              <Part is="sweat" at={[-20, -8]}>
                <path
                  d="M0 -5C4 0 3 4 0 4S-4 0 0 -5ZM-9 2C-5.500 6 -6.500 9.500 -9 9.500S-12.500 6 -9 2Z"
                  fill="#74b8e6"
                />
              </Part>
            </>
          }
          tail={<circle cx="-2" r="5" fill="#ffffff" />}
        />
      </g>
      <Part is="tortoise-shadow" at={[0, -3]}>
        <ellipse rx="19" ry="2.600" className="moving-shadow" />
      </Part>
      <g transform="translate(3 -4) scale(.7)">
        <Body
          name="tortoise"
          coat="#c9c27a"
          shade="#aea55e"
          belly="#e6e0ad"
          shoe="#3f6fb5"
          behind={
            <>
              <path d="M3 -31C-22 -36 -28 -12 -17 4C-10 9 0 6 3 2Z" fill="#5f7a40" />
              <path d="M1 -28C-17 -31 -22 -12 -14 0C-8 4 -2 2 1 0Z" fill="#7f9d5a" />
              <path d="M-9 -23L-3 -16L-6 -7L-14 -8L-16 -17Z" fill="#9ab872" />
            </>
          }
          head={
            <>
              <TortoiseHead />
              <path d="M-15.500 -7Q0 -13 15.500 -6.500L14.500 -11Q0 -17 -13 -11Z" fill="#f4c23c" />
              <path
                d="M-14 -9L-25 -13M-14 -8L-24 -5"
                stroke="#f4c23c"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          }
        />
      </g>
    </>
  );
}

export const runActs: Acts = {
  ...bodyActs(
    "rabbit",
    {
      x: 92,
      lean: 4,
      nearArm: [30, -84],
      farArm: [-34, -80],
      nearLeg: [-14, 10],
      farLeg: [18, 10],
    },
    [
      ...runs(4, 400, { x: 106, lean: 12, head: -6 }, 120),
      [
        1720,
        {
          x: 106,
          up: 4,
          lean: 12,
          nearLeg: [-58, 58],
          farLeg: [38, 22],
          nearArm: [46, -84],
          farArm: [-52, -72],
          nearFoot: -8,
          farFoot: 28,
        },
        "linear",
      ],
    ],
    [
      ...runs(2, 460, { x: 102, lean: 10, head: -4 }),
      ...runs(2, 560, { x: 88, lean: 18, head: 8 }, 920),
      [
        2040,
        {
          x: 84,
          up: 0,
          lean: 34,
          head: 2,
          nearLeg: [-12, 24],
          farLeg: [10, 14],
          nearArm: [-30, -10],
          farArm: [-34, -8],
        },
      ],
    ],
  ),
  ...bodyActs(
    "tortoise",
    { x: -50 },
    [[1, { x: -50 }]],
    [
      ...Array.from({ length: 5 }, (_, turn) =>
        runs(1, 300, { x: -46 + turn * 46, lean: 10, head: -6 }, 300 + turn * 300).map(
          ([at, stance, ease], index) =>
            [at, { ...stance, x: -46 + turn * 46 + index * 11.5 }, ease] as const,
        ),
      ).flat(),
      [
        1800,
        {
          x: 178,
          up: 4,
          lean: 10,
          nearLeg: [-58, 58],
          farLeg: [38, 22],
          nearArm: [46, -84],
          farArm: [-52, -72],
          nearFoot: -8,
          farFoot: 28,
        },
        "linear",
      ],
    ],
  ),
  ears: {
    0: { r: 0 },
    1: [
      [160, { r: -34 }, "out"],
      [520, { r: -46 }],
      [920, { r: -34 }],
      [1320, { r: -46 }],
      [1720, { r: -38 }],
    ],
    2: [
      [920, { r: -30 }],
      [1800, { r: 10 }],
      [2040, { r: 26 }],
    ],
  },
  "rabbit-shadow": {
    0: { x: 72 },
    1: [[120, { x: 83 }]],
    2: [
      [920, { x: 79 }],
      [2040, { x: 66 }],
    ],
  },
  "tortoise-shadow": {
    0: { x: -40 },
    1: [],
    2: [
      [300, { x: -36 }],
      [1800, { x: 132 }, "linear"],
    ],
  },
  puff: {
    0: { o: 0 },
    1: [],
    2: [
      [900, {}],
      [960, { o: 1 }],
      [1300, { sy: 0.5 }],
      [1600, { sy: 1 }],
      [1840, { sy: 0.5 }],
      [2040, { sy: 1.1 }],
    ],
  },
  sweat: {
    0: { o: 0 },
    1: [
      [700, {}],
      [760, { o: 1 }],
      [1200, { x: -10, y: 5 }, "linear"],
      [1240, { o: 0 }],
    ],
    2: [
      [919, { x: 0, y: 0 }],
      [980, { o: 1 }],
      [1400, { x: -6, y: 4 }],
      [1401, { x: 0, y: 0 }],
      [2040, { x: -4, y: 4 }],
    ],
  },
  hills: {
    1: [
      [100, {}],
      [1720, { x: -34 }, "linear"],
    ],
    2: [
      [900, { x: -50 }, "linear"],
      [2040, { x: -62 }, "out"],
    ],
  },
  trees: {
    1: [
      [100, {}],
      [1720, { x: -150 }, "linear"],
    ],
    2: [
      [920, { x: -220 }, "linear"],
      [2040, { x: -249 }, "out"],
    ],
  },
  track: {
    1: [
      [100, {}],
      [1720, { x: -180 }, "linear"],
    ],
    2: [
      [920, { x: -210 }, "linear"],
      [2040, { x: -234 }, "out"],
    ],
  },
  wind: {
    0: { o: 0, x: 16 },
    1: [
      [160, {}],
      [400, { o: 1, x: 0 }, "out"],
      [900, { x: -6 }],
      [1300, { x: 2 }],
      [1720, { x: -2 }],
    ],
    2: [[500, { o: 0 }]],
  },
};

const trees = [-10, 73, 156, 239, 322, 405] as const;
