import { again, type Acts } from "./acting.ts";
import { ElephantHead } from "./elephant-head.tsx";
import { Part } from "./part.tsx";

/** An elephant drives off with a tower of suitcases. Then a bump throws one over its head, and its trunk catches it. */
export function GoOnATrip() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#cdeaf7" />
      <circle cx="14" cy="-71" r="9" fill="#fbd04e" />
      <Part is="hills">
        <path
          d="M-40 -18V-34Q-10 -56 20 -36Q50 -62 84 -36Q110 -52 140 -36Q176 -60 206 -36Q236 -52 266 -34V-18Z"
          fill="#a8d6b0"
        />
      </Part>
      <Part is="sea">
        <path d="M-20 -28H260V-18H-20Z" fill="#8ccfe6" />
      </Part>
      <Part is="palms">
        {palms.map((x) => (
          <g key={x} transform={`translate(${x} -17)`}>
            <path
              d="M0 0Q3 -14 -2 -30"
              fill="none"
              stroke="#a5714a"
              strokeWidth="3.600"
              strokeLinecap="round"
            />
            <path
              d="M-2 -30Q-14 -36 -18 -25Q-9 -29 -2 -30Q-10 -44 -20 -38Q-9 -37 -2 -30Q0 -45 12 -42Q3 -38 -2 -30Q10 -37 15 -26Q7 -30 -2 -30Z"
              fill="#5aa35c"
            />
          </g>
        ))}
      </Part>
      <path d="M-20 -18H186V0H-20Z" fill="#7f8aa3" />
      <path d="M-20 -19.500H186V-16.500H-20Z" fill="#8ccb7a" />
      <Part is="lines">
        <path d="M-20 -6H640" stroke="#ffffff" strokeWidth="2.200" strokeDasharray="18 16" />
      </Part>
      <Part is="bump" at={[190, -9]}>
        <path d="M-8 1Q0 -7 8 1Z" fill="#5f6a83" />
      </Part>
      <Part is="puff" at={[24, -14]}>
        <circle r="4" fill="#ffffff" />
        <circle cx="-7" cy="-2" r="3" fill="#ffffff" />
        <circle cx="-13" cy="1" r="2" fill="#ffffff" />
      </Part>
      <ellipse cx="78" cy="-8" rx="46" ry="2.800" className="moving-shadow" />
      <Part is="car" at={[78, -10]}>
        <Part is="case-1" at={[-19, -44]}>
          <Case wide={30} high={8} colour="#8a5a3a" edge="#6f4529" />
        </Part>
        <Part is="case-2" at={[-20, -52]}>
          <Case wide={24} high={7} colour="#e2805a" edge="#b9582f" />
        </Part>
        <Part is="case-3" at={[-19, -59]}>
          <Case wide={19} high={6} colour="#8a6bb0" edge="#6a4f8e" />
        </Part>
        <path d="M-37 -20L-32 -41Q-31 -44 -28 -44H26Q30 -44 33 -40L42 -22Z" fill="#f4c23c" />
        <ellipse cx="14" cy="-44" rx="16" ry="3.400" fill="#33425c" />
        <Part is="driver" at={[17, -54]}>
          <g transform="scale(.74)">
            <path d="M-11 8H12L15 32H-14Z" fill="#2f8f7c" />
            <path d="M-11 9Q0 16 12 9" fill="none" stroke="#f4c23c" strokeWidth="3" />
            <ElephantHead />
          </g>
        </Part>
        <path d="M-2 -44A16 3.400 0 0 0 30 -44L33 -37H-3Z" fill="#f4c23c" />
        <path
          d="M-2 -44A16 3.400 0 0 0 30 -44"
          fill="none"
          stroke="#c48f1c"
          strokeWidth="1.800"
          strokeLinecap="round"
        />
        <path d="M-30 -23L-26.500 -38H-5V-23ZM0 -23V-38H24Q27 -38 29 -35L35 -23Z" fill="#d8f0fa" />
        <path
          d="M-46 -7V-19Q-46 -24 -41 -24H40Q48 -24 49 -16V-7Q49 -4 46 -4H-43Q-46 -4 -46 -7Z"
          fill="#f4c23c"
        />
        <path d="M-46 -12H49V-7Q49 -4 46 -4H-43Q-46 -4 -46 -7Z" fill="#dca52a" />
        <path d="M6 -23V-38H25L27 -23Z" fill="#2f8f7c" />
        <path d="M18 -31L29 -28" stroke="#93a2b8" strokeWidth="5" strokeLinecap="round" />
        <path d="M31 -32L28.500 -23" stroke="#33425c" strokeWidth="2.200" strokeLinecap="round" />
        <path
          d="M-2.500 -22V-7M4 -18H9"
          stroke="#c48f1c"
          strokeWidth="1.800"
          strokeLinecap="round"
        />
        <path d="M43 -20H48.500V-14H45Q43 -14 43 -16Z" fill="#fff8dc" />
        <path d="M-46 -20H-42V-14H-46Z" fill="#d9543f" />
        <path d="M-36 -45H-3" stroke="#6b7590" strokeWidth="2.400" strokeLinecap="round" />
      </Part>
      <Part is="wheel-back" at={[52, -13]}>
        <Wheel />
      </Part>
      <Part is="wheel-front" at={[108, -13]}>
        <Wheel />
      </Part>
    </>
  );
}

const hum = (least: number, high: number) =>
  again(5, 340, [
    [100 + least, { y: -high, r: -1.2 }],
    [220 + least, { y: 0.6, r: 1 }],
    [340, { y: 0, r: 0 }],
  ]);

export const goOnATripActs: Acts = {
  car: {
    0: { x: -8 },
    1: [
      [60, { r: 0 }],
      [160, { r: -3.5, x: -10 }],
      ...hum(0, 1.8).map(
        ([at, pose, ease]) => [at + 160, { ...pose, x: Math.min(0, -8 + at / 60) }, ease] as const,
      ),
    ],
    2: [
      ...again(1, 300, [
        [120, { y: -1.8, r: -1 }],
        [300, { y: 0, r: 0 }],
      ]),
      [480, {}],
      [600, { y: -9, r: -7 }, "out"],
      [760, { y: -4, r: 5 }],
      [860, { y: 1.5, r: 0 }, "in"],
      [980, { y: 0 }],
      [1240, { y: -1.4 }],
      [1500, { y: 0 }],
      [1760, { y: -1.4 }],
      [1900, { y: 0 }],
    ],
  },
  "wheel-back": {
    1: [
      [100, {}],
      [1800, { r: 1440 }, "linear"],
    ],
    2: [
      [480, { r: 1900 }, "linear"],
      [570, { y: -5, r: 1980 }, "out"],
      [690, { y: 0, r: 2080 }, "in"],
      [1900, { r: 3240 }, "linear"],
    ],
  },
  "wheel-front": {
    1: [
      [100, {}],
      [1800, { r: 1440 }, "linear"],
    ],
    2: [
      [430, { r: 1850 }, "linear"],
      [530, { y: -6, r: 1950 }, "out"],
      [650, { y: 0, r: 2060 }, "in"],
      [1900, { r: 3240 }, "linear"],
    ],
  },
  "case-1": {
    1: hum(40, 1.6),
    2: [
      [500, {}],
      [680, { y: -5, r: -3 }, "out"],
      [900, { y: 0, r: 0 }, "in"],
    ],
  },
  "case-2": {
    1: hum(70, 2.6),
    2: [
      [520, {}],
      [720, { y: -9, r: 5 }, "out"],
      [940, { y: 0, r: 0 }, "in"],
    ],
  },
  "case-3": {
    1: hum(100, 3.2),
    2: [
      [530, {}],
      [800, { x: 37, y: -11, r: 160 }, "out"],
      [1040, { x: 76, y: 2, r: 360 }, "in"],
      [1130, { y: 5 }, "out"],
      [1280, { y: -1 }],
      [1440, { y: 1 }],
      [1900, { y: 1, r: 360 }],
    ],
  },
  driver: {
    1: [
      [160, { r: -8 }],
      [500, { r: 3 }],
      [900, { r: -2 }],
      [1300, { r: 3 }],
      [1800, { r: 0 }],
    ],
    2: [
      [540, {}],
      [680, { y: -5, r: -6 }, "out"],
      [900, { y: 0, r: 0 }],
      [1130, { r: 4 }],
      [1300, { r: 0 }],
    ],
  },
  ear: {
    1: [
      [200, { r: 24, sx: 1.1 }],
      [600, { r: 14 }],
      [1000, { r: 26 }],
      [1400, { r: 14 }],
      [1800, { r: 20 }],
    ],
    2: [
      [600, { r: -10 }],
      [900, { r: 24 }],
      [1500, { r: 10 }],
      [1900, { r: 20 }],
    ],
  },
  trunk: {
    1: [
      [200, { r: -20 }],
      [700, { r: -34 }],
      [1200, { r: -22 }],
      [1800, { r: -30 }],
    ],
    2: [
      [480, {}],
      [760, { r: -66 }, "out"],
      [1040, { r: -52 }],
      [1130, { r: -42 }, "out"],
      [1280, { r: -58 }],
      [1440, { r: -52 }],
      [1900, { r: -52 }],
    ],
  },
  hills: {
    1: [
      [100, {}],
      [1800, { x: -24 }, "linear"],
    ],
    2: [[1900, { x: -52 }, "linear"]],
  },
  sea: {
    1: [
      [100, {}],
      [1800, { x: -30 }, "linear"],
    ],
  },
  palms: {
    1: [
      [100, {}],
      [1800, { x: -132 }, "linear"],
    ],
    2: [[1900, { x: -270 }, "linear"]],
  },
  lines: {
    1: [
      [100, {}],
      [1800, { x: -204 }, "linear"],
    ],
    2: [[1900, { x: -442 }, "linear"]],
  },
  bump: {
    1: [],
    2: [
      [60, {}],
      [980, { x: -210 }, "linear"],
    ],
  },
  puff: {
    0: { o: 0, sx: 0.4, sy: 0.4 },
    1: [
      [90, {}],
      [160, { o: 0.9 }],
      [480, { sx: 1.4, sy: 1.4, x: -18, o: 0 }, "out"],
    ],
  },
};

interface CaseProps {
  wide: number;
  high: number;
  colour: string;
  edge: string;
}

function Case({ wide, high, colour, edge }: CaseProps) {
  return (
    <>
      <path
        d={`M-4 ${-high}V${-high - 2.5}H4V${-high}`}
        fill="none"
        stroke={edge}
        strokeWidth="1.800"
        strokeLinejoin="round"
      />
      <rect x={-wide / 2} y={-high} width={wide} height={high} rx="2.200" fill={colour} />
      <path
        d={`M${-wide / 2 + 5} ${-high}V0M${wide / 2 - 5} ${-high}V0`}
        stroke={edge}
        strokeWidth="2.200"
      />
    </>
  );
}

function Wheel() {
  return (
    <>
      <circle r="9" fill="#33425c" />
      <circle r="5" fill="#dfe6f0" />
      <path d="M-5 0H5M0 -5V5" stroke="#8a93a6" strokeWidth="1.600" />
    </>
  );
}

const palms = [6, 120, 214, 330, 420] as const;
