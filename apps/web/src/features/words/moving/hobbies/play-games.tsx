import { again, type Act, type Acts, type Key } from "./acting.ts";
import { Part } from "./part.tsx";

/** An octopus plays a jumping game. Then it plays with three controllers at once, and three heroes jump. */
export function PlayGames() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#e5e1f6" />
      <path d="M-20 -13H186V0H-20Z" fill="#b3a9de" />
      <path d="M88 -13H162V-7H88Z" fill="#8a5a3a" />
      <path d="M96 -7V-2M154 -7V-2" stroke="#6f4529" strokeWidth="4" strokeLinecap="round" />
      <rect x="82" y="-81" width="82" height="66" rx="5" fill="#33425c" />
      <clipPath id="game-screen">
        <rect x="85.500" y="-77.500" width="75" height="59" rx="2" />
      </clipPath>
      <g clipPath="url(#game-screen)">
        <rect x="85" y="-78" width="76" height="60" fill="#8fd3f0" />
        <Part is="clouds">
          <path
            d="M96 -70H108V-66H112V-62H92V-66H96ZM142 -66H152V-62H156V-58H138V-62H142ZM184 -70H196V-66H200V-62H180V-66H184Z"
            fill="#ffffff"
          />
        </Part>
        <path d="M85 -28H161V-18H85Z" fill="#b8753f" />
        <path d="M85 -28H161V-25H85Z" fill="#6bbf59" />
        <Part is="level">
          <path
            d="M126 -40H138V-28H126ZM176 -40H188V-28H176ZM226 -40H238V-28H226ZM276 -40H288V-28H276ZM326 -40H338V-28H326Z"
            fill="#d9834a"
          />
          <path
            d="M126 -34H138M132 -40V-34M129 -34V-28M176 -34H188M182 -40V-34M226 -34H238M232 -40V-34M276 -34H288M282 -40V-34M326 -34H338M332 -40V-34"
            stroke="#b8632f"
            strokeWidth="1.200"
          />
          <path
            d="M129 -62H135V-54H129ZM179 -62H185V-54H179ZM229 -62H235V-54H229ZM279 -62H285V-54H279Z"
            fill="#fbd04e"
            stroke="#d99a1e"
            strokeWidth="1.200"
          />
        </Part>
        <Part is="hero-3">
          <Hero colour="#8a6bb0" x={-22} />
        </Part>
        <Part is="hero-2">
          <Hero colour="#3f8f7a" x={-11} />
        </Part>
        <Part is="hero">
          <Hero colour="#d9543f" x={0} />
        </Part>
      </g>
      <ellipse cx="47" cy="-4" rx="28" ry="3" className="moving-shadow" />
      <g transform="translate(46 -5) scale(.87)">
        <Part is="octopus">
          <path
            d="M-8 -20C-14 -10 -28 -14 -29 -5C-29 1 -22 1 -21 -4M8 -20C12 -8 26 -12 28 -4C28 1 22 2 20 -3M-3 -18C-6 -8 -14 -6 -14 0M3 -18C5 -8 9 -6 9 0"
            fill="none"
            stroke="#d97a86"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <Part is="pad-high" at={[2, -75]}>
            <path
              d="M-9 3C-14 14 -8 22 -4 30M9 3C15 14 9 22 6 30"
              fill="none"
              stroke="#d97a86"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <Pad colour="#8a6bb0" />
          </Part>
          <Part is="pad-side" at={[-35, -36]}>
            <path
              d="M-6 4C-8 16 8 22 18 20M7 4C8 10 14 12 20 11"
              fill="none"
              stroke="#d97a86"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <Pad colour="#3f8f7a" />
          </Part>
          <Part is="octopus-head" at={[0, -18]}>
            <path
              d="M-20 -4C-28 -26 -20 -48 0 -48S28 -26 20 -4C14 6 -14 6 -20 -4Z"
              fill="#ee97a2"
            />
            <path
              d="M-14 -36Q-10 -43 -3 -43.500"
              fill="none"
              stroke="#f9c3ca"
              strokeWidth="3.600"
              strokeLinecap="round"
            />
            <circle cx="-15" cy="-10" r="2" fill="#d97a86" />
            <circle cx="-11" cy="-5" r="1.500" fill="#d97a86" />
            <Part is="octopus-eyes" at={[5, -20]}>
              <ellipse cx="-7.500" rx="5" ry="6" fill="#ffffff" />
              <ellipse cx="7.500" rx="5" ry="6" fill="#ffffff" />
              <ellipse cx="-5.500" rx="2.800" ry="3.600" fill="#33201c" />
              <ellipse cx="9.500" rx="2.800" ry="3.600" fill="#33201c" />
              <circle cx="-4.500" cy="-1.500" r="1" fill="#ffffff" />
              <circle cx="10.500" cy="-1.500" r="1" fill="#ffffff" />
            </Part>
            <path
              d="M-1 -11Q5 -5.500 11 -11"
              fill="none"
              stroke="#33201c"
              strokeWidth="1.800"
              strokeLinecap="round"
            />
            <Part is="tongue" at={[8, -9]}>
              <path d="M-2 0H3V3Q.5 6 -2 3Z" fill="#d9543f" />
            </Part>
          </Part>
          <Part is="pad" at={[4, -13]}>
            <path
              d="M-14 -7C-22 -4 -18 6 -8 3M16 -7C24 -3 18 6 9 3"
              fill="none"
              stroke="#ee97a2"
              strokeWidth="6.500"
              strokeLinecap="round"
            />
            <Pad colour="#33425c" />
            <Part is="thumb-left" at={[-8, 0]}>
              <circle cy="-1" r="3.400" fill="#ee97a2" />
            </Part>
            <Part is="thumb-right" at={[8, 0]}>
              <circle cy="-1" r="3.400" fill="#ee97a2" />
            </Part>
          </Part>
        </Part>
      </g>
    </>
  );
}

const every = 560;

export const playGamesActs: Acts = {
  level: {
    1: [[1760, { x: -150 }, "linear"]],
  },
  clouds: { 1: [[1760, { x: -28 }, "linear"]], 2: [[1900, { x: -44 }, "linear"]] },
  hero: {
    1: [...jumps(3, 100), [1760, { y: 0 }]],
    2: [
      ...again(
        3,
        every,
        [
          [0, { y: 0 }],
          [170, { y: -24 }, "out"],
          [430, { y: 0 }, "in"],
        ],
        440,
      ),
      [2000, { y: 0 }],
    ],
  },
  "hero-2": {
    0: { o: 0 },
    1: [],
    2: [
      [500, {}],
      [501, { o: 1, y: -50 }],
      [700, { y: 0 }, "in"],
      ...again(
        2,
        every,
        [
          [0, { y: 0 }],
          [170, { y: -24 }, "out"],
          [430, { y: 0 }, "in"],
        ],
        860,
      ),
      [2000, { y: 0 }],
    ],
  },
  "hero-3": {
    0: { o: 0 },
    1: [],
    2: [
      [700, {}],
      [701, { o: 1, y: -50 }],
      [900, { y: 0 }, "in"],
      ...again(
        2,
        every,
        [
          [0, { y: 0 }],
          [170, { y: -24 }, "out"],
          [430, { y: 0 }, "in"],
        ],
        1000,
      ),
      [2000, { y: 0 }],
    ],
  },
  octopus: {
    1: [
      ...again(
        3,
        every,
        [
          [0, { y: 0, sy: 1 }],
          [40, { sy: 0.94, sx: 1.03 }],
          [190, { y: -7, sy: 1.05, sx: 0.98 }, "out"],
          [430, { y: 0, sy: 0.95, sx: 1.03 }, "in"],
          [540, { sy: 1, sx: 1 }],
        ],
        80,
      ),
      [1760, { sy: 1, sx: 1 }],
    ],
    2: again(
      3,
      every,
      [
        [0, { y: 0 }],
        [170, { y: -4 }, "out"],
        [430, { y: 0 }, "in"],
      ],
      440,
    ),
  },
  "octopus-head": {
    1: again(
      3,
      every,
      [
        [0, { r: 0 }],
        [190, { r: 8 }],
        [430, { r: -2 }],
      ],
      80,
    ),
    2: [
      [400, { r: -8 }],
      [800, { r: 8 }],
      [1200, { r: -6 }],
      [1600, { r: 6 }],
      [2000, { r: 0 }],
    ],
  },
  "octopus-eyes": {
    1: [
      [600, {}],
      [660, { sy: 0.1 }],
      [720, { sy: 1 }],
    ],
    2: [
      [380, { sx: 1.12, sy: 1.12 }, "over"],
      [2000, {}],
    ],
  },
  tongue: {
    0: { o: 0, sy: 0.2 },
    1: [
      [240, {}],
      [300, { o: 1, sy: 1 }],
    ],
  },
  pad: {
    1: again(
      3,
      every,
      [
        [0, { r: 0 }],
        [190, { r: 10, y: -2 }],
        [430, { r: -4, y: 0 }],
      ],
      80,
    ),
    2: again(
      4,
      400,
      [
        [0, { r: 0 }],
        [160, { r: 8 }],
        [320, { r: -8 }],
      ],
      200,
    ),
  },
  "pad-high": {
    0: { o: 0, y: 40, sy: 0.3 },
    1: [],
    2: [
      [340, {}],
      [341, { o: 1 }],
      [640, { y: 0, sy: 1 }, "over"],
      ...again(
        3,
        400,
        [
          [0, { r: 0 }],
          [150, { r: 10 }],
          [300, { r: -10 }],
        ],
        700,
      ),
      [2000, { r: 0 }],
    ],
  },
  "pad-side": {
    0: { o: 0, x: -24, y: 20, sx: 0.4, sy: 0.4 },
    1: [],
    2: [
      [160, {}],
      [161, { o: 1 }],
      [460, { x: 0, y: 0, sx: 1, sy: 1 }, "over"],
      ...again(
        3,
        400,
        [
          [0, { r: 0 }],
          [150, { r: -10 }],
          [300, { r: 10 }],
        ],
        600,
      ),
      [2000, { r: 0 }],
    ],
  },
  "thumb-left": presses(60, 3, 300),
  "thumb-right": presses(100, 3, 220),
};

interface HeroProps {
  colour: string;
  x: number;
}

function Hero({ colour, x }: HeroProps) {
  return (
    <g transform={`translate(${112 + x} -28)`}>
      <path d="M-5 -14H-2V-11H2V-14H5V-2H-5Z" fill={colour} />
      <path d="M-1 -9H1V-6H-1ZM3 -9H5V-6H3Z" fill="#ffffff" />
      <path d="M0 -8H1V-6H0ZM4 -8H5V-6H4Z" fill="#33201c" />
      <path d="M-5 -2H-1V0H-5ZM1 -2H5V0H1Z" fill="#33425c" />
    </g>
  );
}

interface PadProps {
  colour: string;
}

function Pad({ colour }: PadProps) {
  return (
    <>
      <path
        d="M-9 -6H9Q15 -6 16 2Q17 9 12 8Q9 7 7 3H-7Q-9 7 -12 8Q-17 9 -16 2Q-15 -6 -9 -6Z"
        fill={colour}
      />
      <path
        d="M-10.500 -1H-5.500M-8 -3.500V1.500"
        stroke="#ffffff"
        strokeWidth="1.800"
        strokeLinecap="round"
      />
      <circle cx="6" cy="0" r="1.500" fill="#fbd04e" />
      <circle cx="10" cy="-2" r="1.500" fill="#ee7d5a" />
    </>
  );
}

function jumps(times: number, from: number): Key[] {
  return again(
    times,
    every,
    [
      [0, { y: 0 }],
      [170, { y: -20 }, "out"],
      [290, { y: -20 }],
      [430, { y: 0 }, "in"],
    ],
    from,
  );
}

function presses(from: number, times: number, side: number): Act {
  return {
    1: again(
      times,
      every,
      [
        [0, { y: 0 }],
        [60, { y: 2.4 }],
        [140, { y: 0 }],
        [side, { y: 0 }],
        [side + 60, { y: 2.4 }],
        [side + 130, { y: 0 }],
      ],
      from,
    ),
    2: again(
      6,
      260,
      [
        [0, { y: 0 }],
        [60, { y: 2.4 }],
        [140, { y: 0 }],
      ],
      300 + side / 4,
    ),
  };
}
