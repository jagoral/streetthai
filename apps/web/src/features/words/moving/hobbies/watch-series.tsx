import type { Act, Acts } from "./acting.ts";
import { Part } from "./part.tsx";

/** A sloth in a blanket cannot leave a hero on a cliff, so it watches the next episode. Then two more, and a bird has built a nest on its head. */
export function WatchSeries() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#fdf0cf" />
      <path d="M-20 -10H186V0H-20Z" fill="#e9c99a" />
      <ellipse cx="42" cy="-2.500" rx="52" ry="2.600" className="moving-shadow" />
      <path d="M-6 -6V-2M76 -6V-2" stroke="#8a5a3a" strokeWidth="5" strokeLinecap="round" />
      <path d="M-14 -48Q-14 -57 -5 -57H50Q59 -57 59 -48V-8H-14Z" fill="#e2805a" />
      <path d="M-14 -20H80Q86 -20 86 -14V-5H-14Z" fill="#cf6b48" />
      <Part is="feet" at={[80, -20]}>
        <Foot />
        <g transform="translate(8 1)">
          <Foot />
        </g>
      </Part>
      <Part is="sloth" at={[42, -16]}>
        <path
          d="M-36 4C-40 -16 -30 -31 -14 -34H14C28 -31 28 -17 42 -14C49 -12 50 0 44 4Z"
          fill="#4f9aa8"
        />
        <path
          d="M-31 -8L-25 -13M-22 -20L-16 -25M-18 -3L-12 -8M-4 -14L2 -19M8 -4L14 -9M16 -19L21 -23M26 -5L32 -10"
          stroke="#a9dbdf"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Part is="head" at={[6, -35]}>
          <ellipse rx="22" ry="18" fill="#a98a66" />
          <path
            d="M-9 -15Q-6 -20 0 -18Q3 -22 9 -17"
            fill="none"
            stroke="#8e7252"
            strokeWidth="2.400"
            strokeLinecap="round"
          />
          <ellipse cx="5" cy="1.500" rx="16.500" ry="13" fill="#f3e3c4" />
          <ellipse
            cx="-3.500"
            cy="-.500"
            rx="6.600"
            ry="4.600"
            transform="rotate(-24 -3.500 -.500)"
            fill="#7d6248"
          />
          <ellipse
            cx="14"
            cy="-.500"
            rx="6"
            ry="4.600"
            transform="rotate(24 14 -.500)"
            fill="#7d6248"
          />
          <Part is="gaze">
            <circle cx="-2" cy="-1" r="3.200" fill="#ffffff" />
            <circle cx="13" cy="-1" r="3.200" fill="#ffffff" />
            <circle cx="-1" cy="-.800" r="2.300" fill="#33201c" />
            <circle cx="14" cy="-.800" r="2.300" fill="#33201c" />
          </Part>
          <Part is="lids" at={[0, -5]}>
            <path d="M-6.500 0H2.500V4.500H-6.500ZM8.500 0H17.500V4.500H8.500Z" fill="#7d6248" />
          </Part>
          <ellipse cx="6.500" cy="4.500" rx="3.800" ry="2.600" fill="#33201c" />
          <path
            d="M-3 8Q6 13.500 15 8"
            fill="none"
            stroke="#33201c"
            strokeWidth="1.700"
            strokeLinecap="round"
          />
          <Part is="nest" at={[0, -16]}>
            <path d="M-13 -5Q0 0 13 -5Q12 5 0 5T-13 -5Z" fill="#8a5a3a" />
            <path
              d="M-15 -6L-4 1M-9 -7L5 2M15 -6L3 2M9 -7L-4 3M-12 0L11 -2"
              stroke="#b98a58"
              strokeWidth="1.500"
              strokeLinecap="round"
            />
          </Part>
        </Part>
        <path d="M-17 -27C-10 -16 19 -15 26 -26L29 -20C20 -7 -13 -8 -22 -21Z" fill="#3f8492" />
      </Part>
      <Part is="bird">
        <Bird />
      </Part>
      <path d="M102 -14H160V-9H102Z" fill="#a5714a" />
      <path
        d="M108 -9V-3M154 -9V-3M131 -14V-20"
        stroke="#8a5a3a"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="96" y="-79" width="69" height="62" rx="4" fill="#33425c" />
      <clipPath id="series-screen">
        <rect x="99" y="-76" width="63" height="56" rx="2" />
      </clipPath>
      <g clipPath="url(#series-screen)">
        <rect x="99" y="-76" width="63" height="56" fill="#bfe6f5" />
        <path d="M134 -66Q136 -71 141 -69Q146 -73 150 -67Q155 -67 154 -63H134Z" fill="#ffffff" />
        <path d="M99 -36Q116 -44 132 -37T162 -39V-30H99Z" fill="#8fd0b0" />
        <path d="M99 -54H124Q128 -54 126 -50L121 -44L123 -38L118 -30H99Z" fill="#c98a5a" />
        <path d="M99 -54H124Q128 -54 126 -50H99Z" fill="#7dbb63" />
        <Part is="hero">
          <Part is="balloon">
            <path d="M0 0V-5" stroke="#33425c" strokeWidth=".9" />
            <ellipse cy="-10.500" rx="5" ry="5.800" fill="#e2584a" />
            <circle cx="-1.700" cy="-12.500" r="1.100" fill="#ffffff" />
          </Part>
          <Hero />
        </Part>
        <path d="M99 -32H162V-20H99Z" fill="#33425c" />
        {episodes.map(({ name, digit }, index) => (
          <g key={name} transform={`translate(${108 + index * 15} -26)`}>
            <rect x="-6" y="-4.500" width="12" height="9" rx="1.800" fill="#5f6d8c" />
            <Part is={`playing-${index + 1}`}>
              <rect x="-6" y="-4.500" width="12" height="9" rx="1.800" fill="#f4a62c" />
            </Part>
            <path
              d={digit}
              transform="scale(.32)"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
        {episodes.map(({ name, colour, digit }) => (
          <Part key={name} is={name}>
            <path d="M99 -76H162V-20H99Z" fill={colour} />
            <path
              d={digit}
              transform="translate(120 -48)"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M137 -56L151 -48L137 -40Z"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </Part>
        ))}
      </g>
    </>
  );
}

const episodes = [
  { name: "episode-1", colour: "#4f78b8", digit: "M-4 -6L1 -9.500V9.500" },
  { name: "episode-2", colour: "#d9663a", digit: "M-6 -5C-5 -11 6 -11 6 -4C6 1 -4 4 -6 9.500H7" },
  {
    name: "episode-3",
    colour: "#8a6bb0",
    digit: "M-6 -7C-2 -12 6 -9 5 -4C4 -1 1 -.500 -1 -.500C3 -.500 7 1 6 5.500C5 11 -4 11 -7 6.500",
  },
  { name: "episode-4", colour: "#3f8f7a", digit: "M3 9.500V-9.500L-7 4H8" },
] as const;

const hanging = { x: 127, y: -52, r: 0 } as const;

export const watchSeriesActs: Acts = {
  "episode-1": {
    1: [
      [180, {}],
      [290, { y: -58 }, "in"],
    ],
  },
  "episode-2": card(900, 1),
  "episode-3": card(40, 2),
  "episode-4": card(760, 2),
  "playing-1": {
    1: [
      [940, {}],
      [941, { o: 0 }],
    ],
  },
  "playing-2": {
    0: { o: 0 },
    1: [
      [940, {}],
      [941, { o: 1 }],
    ],
    2: [
      [80, {}],
      [81, { o: 0 }],
    ],
  },
  "playing-3": {
    0: { o: 0 },
    2: [
      [80, {}],
      [81, { o: 1 }],
      [800, {}],
      [801, { o: 0 }],
    ],
  },
  "playing-4": {
    0: { o: 0 },
    2: [
      [800, {}],
      [801, { o: 1 }],
    ],
  },
  hero: {
    0: { x: 108, y: -70 },
    1: [
      [260, {}],
      [330, { x: 113, y: -73 }],
      [400, { x: 118, y: -70 }],
      [470, { x: 123, y: -74 }],
      [600, { ...hanging }, "in"],
      [700, { r: -20 }],
      [820, { r: 16 }],
      [940, { r: -10 }],
      [1010, {}],
      [1011, { x: 138, y: -46, r: 0 }],
      [1400, { x: 143, y: -53, r: 6 }, "out"],
      [1750, { x: 145, y: -51, r: 0 }],
    ],
    2: [
      [160, {}],
      [161, { ...hanging }],
      [420, { r: -20 }],
      [560, { r: 16 }],
      [700, { r: -16 }],
      [860, { r: 10 }],
      [880, {}],
      [881, { x: 138, y: -46, r: 0 }],
      [1350, { x: 144, y: -54, r: 6 }, "out"],
      [1800, { x: 146, y: -51, r: 0 }],
    ],
  },
  balloon: {
    0: { o: 0 },
    1: [
      [1010, {}],
      [1011, { o: 1 }],
    ],
    2: [
      [160, {}],
      [161, { o: 0 }],
      [880, {}],
      [881, { o: 1 }],
    ],
  },
  sloth: {
    1: [
      [460, {}],
      [640, { r: 3, sy: 1.03 }, "out"],
      [1050, { r: 3.5 }],
      [1400, { r: -1, sy: 0.97 }],
      [1750, { r: 0, sy: 1 }],
    ],
    2: [
      [900, {}],
      [1350, { sy: 1.015 }],
      [1800, { sy: 1 }],
    ],
  },
  head: {
    1: [
      [460, {}],
      [640, { r: -6, y: -3 }, "out"],
      [1050, { r: -4 }],
      [1400, { r: 5, y: 1 }],
      [1750, { r: 0, y: 0 }],
    ],
    2: [
      [620, {}],
      [700, { y: 1.5 }],
      [820, { y: 0 }],
    ],
  },
  gaze: {
    1: [
      [500, {}],
      [620, { x: 0.8, y: 0.6 }],
      [1750, { x: 0.6, y: 0 }],
    ],
    2: [
      [1380, {}],
      [1520, { x: 0, y: -1.6 }],
      [1800, {}],
    ],
  },
  lids: {
    1: [
      [500, {}],
      [600, { sy: 0 }, "out"],
      [1150, {}],
      [1400, { sy: 0.9 }],
      [1750, { sy: 0.6 }],
    ],
    2: [
      [300, { sy: 0.9 }],
      [1380, {}],
      [1520, { sy: 0.1 }, "out"],
      [1800, { sy: 0.3 }],
    ],
  },
  feet: {
    1: [
      [500, {}],
      [600, { r: -10 }, "out"],
      [1100, {}],
      [1300, { r: 4 }],
      [1750, { r: 0 }],
    ],
  },
  nest: {
    0: { sx: 0, sy: 0 },
    2: [
      [640, {}],
      [760, { sx: 0.6, sy: 0.5 }, "out"],
      [900, {}],
      [1010, { sx: 0.9, sy: 0.8 }, "out"],
      [1130, {}],
      [1240, { sx: 1, sy: 1 }, "over"],
    ],
  },
  bird: {
    0: { x: 186, y: -84, sx: -1 },
    2: [
      [160, {}],
      [420, { x: 100, y: -82 }],
      [640, { x: 50, y: -68 }, "in"],
      [760, {}],
      [830, { y: -75 }, "out"],
      [900, { y: -69 }, "in"],
      [1000, { y: -76, x: 47 }, "out"],
      [1070, { y: -71, x: 45 }, "in"],
      [1180, { y: -77 }, "out"],
      [1181, { sx: 1 }],
      [1300, { x: 48, y: -71 }, "in"],
      [1500, { sy: 0.94 }],
      [1800, { sy: 1 }],
    ],
  },
  wing: {
    2: [
      [160, { r: -50 }],
      [250, { r: 40 }],
      [340, { r: -50 }],
      [430, { r: 40 }],
      [520, { r: -50 }],
      [640, { r: 0 }],
    ],
  },
  twig: {
    2: [
      [1070, {}],
      [1100, { o: 0 }],
    ],
  },
};

function Hero() {
  return (
    <>
      <path d="M1 7L-7 15L1 14Z" fill="#e2584a" />
      <path d="M0 0L-.500 8M1 8L4 11" stroke="#9a9db0" strokeWidth="1.800" strokeLinecap="round" />
      <path
        d="M-.500 13L-2 17M1 13L3 16.500"
        stroke="#9a9db0"
        strokeWidth="1.900"
        strokeLinecap="round"
      />
      <ellipse cy="11" rx="2.800" ry="4" fill="#4f78b8" />
      <circle cx="-2.800" cy="1.800" r="2.300" fill="#eebfc0" />
      <circle cx="4" cy="1.600" r="2.200" fill="#eebfc0" />
      <ellipse cx="1" cy="5" rx="4.400" ry="3.700" fill="#b5b8c8" />
      <circle cx="1" cy="4.500" r=".8" fill="#33201c" />
      <circle cx="3.800" cy="4.500" r=".8" fill="#33201c" />
    </>
  );
}

function Foot() {
  return (
    <>
      <path d="M-5 5V-4Q-5 -9 0 -9T5 -4V5Z" fill="#a98a66" />
      <path
        d="M-3 -8V-12M0 -9V-13.500M3 -8V-12"
        stroke="#7d6248"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
    </>
  );
}

function Bird() {
  return (
    <>
      <path d="M-7 -4L-14 -8L-12 -2Z" fill="#3b5f99" />
      <path d="M-8 -2C-9 -11 -3 -15 3 -14C9 -13 9 -5 5 0H-3Q-7 0 -8 -2Z" fill="#4f86c6" />
      <path d="M1 -1Q7 -2 7 -7Q2 -7 -1 -2Z" fill="#fbe0ae" />
      <path d="M7 -11L12.500 -9L7 -7.500Z" fill="#f4a62c" />
      <circle cx="4" cy="-10" r="1.400" fill="#33201c" />
      <Part is="wing" at={[-1, -7]}>
        <path d="M2 -1C-3 -3 -9 -1 -11 3C-5 6 2 5 2 -1Z" fill="#3b5f99" />
      </Part>
      <Part is="twig" at={[11, -9]}>
        <path d="M-1 -5L2 6M0 0L4 -2" stroke="#8a5a3a" strokeWidth="1.700" strokeLinecap="round" />
      </Part>
    </>
  );
}

function card(from: number, step: 1 | 2): Act {
  return {
    0: { y: 58 },
    [step]: [
      [from, {}],
      [from + 90, { y: 0 }, "out"],
      [from + 250, {}],
      [from + 350, { y: -58 }, "in"],
    ],
  };
}
