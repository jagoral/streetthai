import type { Act, Acts } from "./acting.ts";
import { Part } from "./part.tsx";

/** A bookworm follows the lines and turns the page. Then the story comes out of the book: a whale jumps from page to page. */
export function Read() {
  return (
    <>
      <path d="M-70 -90H236V0H-70Z" fill="#e4eff7" />
      <path d="M-70 -72H40M128 -72H236" stroke="#a5714a" strokeWidth="4" />
      <path
        d="M4 -74V-86H11V-74ZM12 -74V-88H18V-74ZM134 -74V-88H142V-74ZM152 -74V-85H158V-74Z"
        fill="#d9834a"
      />
      <path
        d="M20 -74V-84H28V-74ZM30 -74L34 -87L40 -85L36 -74ZM143 -74V-84H150V-74ZM159 -74V-88H167V-74Z"
        fill="#5f9a8b"
      />
      <path d="M-70 -12H236V0H-70Z" fill="#c98d5c" />
      <path d="M-70 -12H236V-9.500H-70Z" fill="#dba577" />
      <Part is="worm" at={[56, -44]}>
        <circle cy="12" r="9.500" fill="#7dbb63" />
        <circle cy="3" r="9.500" fill="#93cc78" />
        <Part is="worm-head" at={[0, -8]}>
          <WormHead eyes="eyes" />
          <Part is="wow" at={[0, 8]}>
            <ellipse rx="4" ry="4" fill="#7a3f35" />
          </Part>
        </Part>
      </Part>
      <ellipse cx="83" cy="-4" rx="70" ry="3" className="moving-shadow" />
      <path
        d="M83 -5Q48 -13 11 -5V-37Q48 -45 83 -37Q118 -45 155 -37V-5Q118 -13 83 -5Z"
        fill="#d9543f"
      />
      <path
        d="M83 -7Q50 -15 15 -8V-39Q50 -46 83 -39Q116 -46 151 -39V-8Q116 -15 83 -7Z"
        fill="#fffaf0"
      />
      <path d="M83 -7V-39" stroke="#e0d3bd" strokeWidth="2.200" />
      <path
        d="M23 -33Q50 -39 75 -34M23 -26Q50 -32 75 -27M23 -19Q46 -24 62 -21"
        fill="none"
        stroke="#b8c2d4"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <path
        d="M91 -34Q116 -39 143 -33M91 -27Q116 -32 143 -26M91 -20Q112 -24 128 -21"
        fill="none"
        stroke="#b8c2d4"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <Part is="page" at={[83, -7]}>
        <path
          d="M0 0Q33 -8 68 -1V-32Q33 -39 0 -32Z"
          fill="#fffdf8"
          stroke="#e0d3bd"
          strokeWidth="1.200"
        />
        <path
          d="M8 -27Q33 -32 60 -26M8 -20Q33 -25 60 -19M8 -13Q30 -17 46 -14"
          fill="none"
          stroke="#b8c2d4"
          strokeWidth="2.200"
          strokeLinecap="round"
        />
      </Part>
      <Part is="sea-left" at={[48, -20]}>
        <Sea />
      </Part>
      <Part is="sea-right" at={[118, -20]}>
        <Sea />
      </Part>
      <clipPath id="read-story">
        <path d="M-70 -140H236V-20Q118 -14 83 -20Q48 -14 -20 -20Z" />
      </clipPath>
      <g clipPath="url(#read-story)">
        <Part is="whale" at={[118, -20]}>
          <g transform="scale(-1 1)">
            <path
              d="M-22 -4C-24 -20 -8 -27 6 -22C16 -18 18 -10 24 -12C24 -18 28 -22 34 -22C33 -17 33 -14 36 -10C31 -8 29 -7 27 -5C22 6 10 10 -4 10C-15 10 -21 5 -22 -4Z"
              fill="#4f8fc0"
            />
            <path d="M-22 -3C-12 3 4 3 18 -1C10 8 2 10 -4 10C-15 10 -21 5 -22 -3Z" fill="#dcecf6" />
            <circle cx="-13" cy="-9" r="1.900" fill="#33201c" />
            <path
              d="M-21 -4Q-17 -1 -12 -3"
              fill="none"
              stroke="#33425c"
              strokeWidth="1.400"
              strokeLinecap="round"
            />
            <Part is="spout" at={[-5, -23]}>
              <path
                d="M0 0V-9M0 -8Q-2 -15 -9 -13M0 -8Q2 -15 9 -13"
                fill="none"
                stroke="#8fd0ec"
                strokeWidth="3.200"
                strokeLinecap="round"
              />
            </Part>
          </g>
        </Part>
      </g>
      <Part is="waves-left" at={[48, -20]}>
        <Waves />
      </Part>
      <Part is="waves-right" at={[118, -20]}>
        <Waves />
      </Part>
      <Part is="drops" at={[83, -40]}>
        <path
          d="M-14 -4Q-18 2 -14 4Q-10 2 -14 -4ZM0 -14Q-4 -8 0 -6Q4 -8 0 -14ZM15 -5Q11 1 15 3Q19 1 15 -5Z"
          fill="#6fc0e4"
        />
      </Part>
    </>
  );
}

export const readActs: Acts = {
  worm: {
    0: { x: -18 },
    1: [
      [100, {}],
      [560, { x: 46 }, "linear"],
      [680, { x: 66 }],
      [860, { x: 14 }],
      [960, { x: -18 }],
      [1080, {}],
      [1640, { x: 38 }, "linear"],
    ],
    2: [
      [200, { x: 38 }],
      [420, { x: 26, y: -10 }, "out"],
      [1000, { x: 22, y: -8 }],
      [1300, { x: 0, y: 0 }],
    ],
  },
  "worm-head": {
    0: { r: -4 },
    1: [
      [560, { r: 6 }],
      [680, { r: 16 }],
      [860, { r: -16 }],
      [1000, { r: -4 }],
      [1640, { r: 6 }],
    ],
    2: [
      [420, { r: -16 }],
      [800, { r: 2 }],
      [1100, { r: 14 }],
      [1400, { r: 8 }],
    ],
  },
  eyes: {
    0: { x: -2, y: 2.4 },
    1: [
      [100, {}],
      [560, { x: 2.4 }],
      [860, { x: -2 }],
      [1080, {}],
      [1640, { x: 2.2 }],
    ],
    2: [
      [200, {}],
      [420, { x: -2.6, y: -0.5 }],
      [760, { x: 0, y: -2.6 }],
      [1100, { x: 2.6, y: 0 }],
      [1400, { x: 2.6, y: 1 }],
    ],
  },
  wow: {
    0: { sx: 0, sy: 0 },
    2: [
      [260, {}],
      [420, { sx: 1, sy: 1.1 }, "over"],
      [1300, { sx: 0.8, sy: 0.8 }],
    ],
  },
  page: {
    1: [
      [640, {}],
      [780, { sx: 0.04, sy: 1.12 }, "in"],
      [940, { sx: -1, sy: 1 }, "out"],
    ],
  },
  "sea-left": sea(120, 1000),
  "waves-left": sea(120, 1000),
  "sea-right": sea(760),
  "waves-right": sea(760),
  whale: {
    0: { o: 0, x: -76, y: 34, r: -50 },
    2: [
      [260, {}],
      [261, { o: 1 }],
      [640, { x: -44, y: -16, r: -24 }, "out"],
      [800, { x: -28, y: -19, r: 0 }, "linear"],
      [1120, { x: 0, y: 30, r: 46 }, "in"],
      [1121, { x: -2, y: 34, r: 0 }],
      [1420, { y: 4 }, "over"],
      [1600, { y: 7 }],
      [1800, { y: 5 }],
    ],
  },
  spout: {
    0: { sx: 0, sy: 0 },
    2: [
      [1380, {}],
      [1580, { sx: 1, sy: 1 }, "over"],
      [1700, { sy: 0.86 }],
      [1800, { sy: 1 }],
    ],
  },
  drops: {
    0: { o: 0, sx: 0.3, sy: 0.3, x: 30, y: 6 },
    2: [
      [1060, {}],
      [1090, { o: 1 }],
      [1280, { sx: 1.3, sy: 1.3, y: -20, x: 20 }, "out"],
      [1480, { y: 0, o: 0 }, "in"],
    ],
  },
};

function Sea() {
  return <ellipse rx="28" ry="7.500" fill="#6fc0e4" />;
}

function Waves() {
  return (
    <path d="M-27 2Q-20 -3 -13.500 2T0 2T13.500 2T27 2Q22 7.500 0 7.500T-27 2Z" fill="#8fd0ec" />
  );
}

interface WormHeadProps {
  /** The name of the act of its eyes. */
  eyes: string;
}

function WormHead({ eyes }: WormHeadProps) {
  return (
    <>
      <path
        d="M-6 -11Q-8 -18 -12 -19M6 -11Q8 -18 12 -19"
        fill="none"
        stroke="#5e9a4b"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <circle cx="-12" cy="-19" r="2.400" fill="#f4b52e" />
      <circle cx="12" cy="-19" r="2.400" fill="#f4b52e" />
      <ellipse rx="15" ry="13" fill="#a5d989" />
      <circle cx="-6.500" cy="-1" r="6" fill="#ffffff" stroke="#33425c" strokeWidth="1.900" />
      <circle cx="6.500" cy="-1" r="6" fill="#ffffff" stroke="#33425c" strokeWidth="1.900" />
      <path d="M-1 -2Q0 -3 1 -2" fill="none" stroke="#33425c" strokeWidth="1.900" />
      <Part is={eyes} at={[0, 0]}>
        <circle cx="-6.500" cy="0" r="2.700" fill="#33201c" />
        <circle cx="6.500" cy="0" r="2.700" fill="#33201c" />
        <circle cx="-5.600" cy="-1" r=".9" fill="#ffffff" />
        <circle cx="7.400" cy="-1" r=".9" fill="#ffffff" />
      </Part>
      <path
        d="M-3 7.500Q0 10 3 7.500"
        fill="none"
        stroke="#4c7a34"
        strokeWidth="1.600"
        strokeLinecap="round"
      />
    </>
  );
}

function sea(from: number, until?: number): Act {
  return {
    0: { sx: 0, sy: 0 },
    2: [
      [from, {}],
      [from + 200, { sx: 1, sy: 1 }, "out"],
      ...(until === undefined
        ? []
        : ([
            [until, {}],
            [until + 250, { sx: 0, sy: 0 }],
          ] as const)),
    ],
  };
}
