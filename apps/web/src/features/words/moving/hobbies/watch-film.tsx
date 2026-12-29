import type { ReactNode } from "react";
import { again, type Act, type Acts } from "./acting.ts";
import { Part } from "./part.tsx";

/** The curtain opens and a rocket flies to the moon. Then the moon opens its mouth, and all popcorn flies. */
export function WatchFilm() {
  return (
    <>
      <path d="M-20 -90H186V0H-20Z" fill="#f2d9dd" />
      <path d="M20 -83H146V-24H20Z" fill="#33425c" />
      <clipPath id="film-screen">
        <path d="M23 -80H143V-27H23Z" />
      </clipPath>
      <g clipPath="url(#film-screen)">
        <path d="M23 -80H143V-27H23Z" fill="#7fb7e6" />
        <path d="M23 -80H143V-60H23Z" fill="#9dcaee" />
        <g fill="#fff6d8">
          <path d="M40 -73L41.500 -70L44.500 -69L41.500 -68L40 -65L38.500 -68L35.500 -69L38.500 -70ZM72 -77L73 -75L75 -74.500L73 -74L72 -72L71 -74L69 -74.500L71 -75ZM88 -44L89 -42L91 -41.500L89 -41L88 -39L87 -41L85 -41.500L87 -42Z" />
        </g>
        <Part is="moon" at={[118, -55]}>
          <circle r="19" fill="#f7dc7a" />
          <circle cx="-3" cy="-13" r="3" fill="#e6c354" />
          <circle cx="12" cy="8" r="3.600" fill="#e6c354" />
          <circle cx="9" cy="-10" r="2" fill="#e6c354" />
          <ellipse cx="-8" cy="-4" rx="2.200" ry="2.800" fill="#33201c" />
          <ellipse cx="2" cy="-4" rx="2.200" ry="2.800" fill="#33201c" />
          <circle cx="-8.500" cy="-5" r=".8" fill="#ffffff" />
          <circle cx="1.500" cy="-5" r=".8" fill="#ffffff" />
          <Part is="moon-smile">
            <path
              d="M-7 4Q-3 8 1 4"
              fill="none"
              stroke="#33201c"
              strokeWidth="1.800"
              strokeLinecap="round"
            />
          </Part>
          <Part is="moon-mouth" at={[-5, 7]}>
            <ellipse rx="10" ry="9" fill="#8e3b3f" />
            <path d="M-7 -6Q0 -10 7 -6L6 -3.500H-6Z" fill="#ffffff" />
            <ellipse cy="5" rx="6" ry="3" fill="#e5806f" />
          </Part>
        </Part>
        <Part is="rocket">
          <Part is="flame" at={[-11, 0]}>
            <path d="M1 -3.500L-10 0L1 3.500Z" fill="#f59a3c" />
            <path d="M1 -1.800L-5 0L1 1.800Z" fill="#fde08a" />
          </Part>
          <path d="M-7 -4L-13 -9L-12 0L-13 9L-7 4Z" fill="#d9663a" />
          <path d="M-11 -5H2Q11 -4 15 0Q11 4 2 5H-11Z" fill="#ffffff" />
          <path d="M6 -4.200Q12 -3 15 0Q12 3 6 4.200Z" fill="#d9663a" />
          <circle cx="0" cy="0" r="2.800" fill="#4f78b8" />
        </Part>
      </g>
      <Part is="curtain-left" at={[14, -86]}>
        <Curtain />
      </Part>
      <g transform="translate(152 -86) scale(-1 1)">
        <Part is="curtain-right">
          <Curtain />
        </Part>
      </g>
      <path
        d="M-20 -90H186V-79Q176 -72 166 -79Q156 -72 145 -79Q135 -72 124 -79Q114 -72 104 -79Q93 -72 83 -79Q72 -72 62 -79Q52 -72 42 -79Q31 -72 21 -79Q10 -72 0 -79Q-10 -72 -20 -79Z"
        fill="#b23a48"
      />
      <path d="M-20 -16H186V0H-20Z" fill="#c98f98" />
      <Viewer name="mouse" at={[33, 4]} neck="#a7a9b8">
        <Part is="mouse-ears" at={[0, -29]}>
          <circle cx="-13" cy="-9" r="9.500" fill="#a7a9b8" />
          <circle cx="13" cy="-9" r="9.500" fill="#a7a9b8" />
          <circle cx="-13" cy="-9" r="5.500" fill="#8f91a3" />
          <circle cx="13" cy="-9" r="5.500" fill="#8f91a3" />
        </Part>
        <ellipse cy="-24" rx="15" ry="13" fill="#b9bbc9" />
      </Viewer>
      <Viewer name="fox" at={[83, 4]} neck="#c8602c">
        <path d="M-15 -28L-15 -45L-2 -36ZM15 -28L15 -45L2 -36Z" fill="#c8602c" />
        <ellipse cy="-25" rx="17" ry="14" fill="#e07b3f" />
      </Viewer>
      <Viewer name="panda" at={[133, 4]} neck="#3b3f4c">
        <circle cx="-13" cy="-36" r="6.500" fill="#3b3f4c" />
        <circle cx="13" cy="-36" r="6.500" fill="#3b3f4c" />
        <ellipse cy="-25" rx="18" ry="15" fill="#f7f5f2" />
      </Viewer>
      <Part is="bucket" at={[106, 2]}>
        <g fill="#fff3cf">
          <circle cx="-6" cy="-17" r="4" />
          <circle cy="-19" r="4.600" />
          <circle cx="6" cy="-17" r="4" />
        </g>
        <path d="M-10 -16H10L8 2H-8Z" fill="#ffffff" />
        <path d="M-10 -16H-6L-5 2H-8ZM-2 -16H2L1.600 2H-1.600ZM6 -16H10L8 2H5Z" fill="#d9663a" />
      </Part>
      {corn.map(([name]) => (
        <Part key={name} is={name} at={[106, -15]}>
          <Popcorn />
        </Part>
      ))}
      <Part is="snack" at={[106, -17]}>
        <Popcorn />
      </Part>
    </>
  );
}

const corn = [
  ["corn-1", -44, -30, 4],
  ["corn-4", -6, -58, 9],
  ["corn-6", 27, -54, -23],
] as const;

export const watchFilmActs: Acts = {
  "curtain-left": {
    0: { sx: 0.99 },
    1: [
      [60, {}],
      [620, { sx: 0.16 }, "inOut"],
      [760, { sx: 0.12 }],
      [900, { sx: 0.14 }],
    ],
  },
  "curtain-right": {
    0: { sx: 0.99 },
    1: [
      [60, {}],
      [620, { sx: 0.16 }, "inOut"],
      [760, { sx: 0.12 }],
      [900, { sx: 0.14 }],
    ],
  },
  rocket: {
    0: { x: 24, y: -34, r: -34 },
    1: [
      [260, {}],
      [1700, { x: 86, y: -56, r: -4 }, "out"],
    ],
    2: [
      [330, { x: 92, y: -55 }],
      [470, { x: 90, y: -55 }],
      [620, { x: 114, y: -48, r: 6, sx: 0.4, sy: 0.4 }, "in"],
      [660, { o: 0 }],
    ],
  },
  flame: {
    1: again(9, 180, [
      [90, { sx: 1.35 }],
      [180, { sx: 0.8 }],
    ]),
    2: again(3, 180, [
      [90, { sx: 1.35 }],
      [180, { sx: 0.8 }],
    ]),
  },
  moon: {
    1: [
      [700, {}],
      [1200, { r: -6 }],
      [1700, { r: 0 }],
    ],
    2: [
      [260, {}],
      [480, { sx: 1.36, sy: 1.36, x: -4 }, "over"],
      [660, {}],
      [760, { sx: 1.2, sy: 1.34 }],
      [900, { sx: 1.28, sy: 1.22 }],
      [1040, { sx: 1.24, sy: 1.24 }],
    ],
  },
  "moon-smile": {
    2: [
      [260, {}],
      [300, { o: 0 }],
      [700, {}],
      [760, { o: 1 }],
    ],
  },
  "moon-mouth": {
    0: { sx: 0, sy: 0, o: 0 },
    1: [],
    2: [
      [250, { o: 1 }],
      [480, { sx: 1, sy: 1 }, "over"],
      [640, {}],
      [740, { sx: 0.5, sy: 0 }, "in"],
      [741, { o: 0 }],
    ],
  },
  mouse: jump(0),
  "mouse-ears": {
    1: [
      [1000, {}],
      [1100, { sy: 1.12 }],
      [1300, { sy: 1 }],
    ],
    2: [
      [500, {}],
      [640, { sy: 0.8 }],
      [820, { sy: 1.25 }],
      [1000, { sy: 1 }],
    ],
  },
  fox: jump(50),
  panda: jump(20),
  bucket: {
    2: [
      [500, {}],
      [620, { y: -10, r: -10 }, "out"],
      [820, { y: 0, r: 6 }, "in"],
      [960, { r: 0 }],
    ],
  },
  snack: {
    0: { o: 1 },
    1: [
      [880, {}],
      [1080, { x: 10, y: -14, r: 90 }, "out"],
      [1240, { x: 20, y: -9, r: 160 }, "in"],
      [1260, { o: 0 }],
    ],
  },
  ...Object.fromEntries(
    corn.map(([name, x, y, rest], index): [string, Act] => [
      name,
      {
        0: { o: 0 },
        1: [],
        2: [
          [540, {}],
          [541, { o: 1 }],
          [800 + index * 12, { x: x * 0.7, y, r: 200 }, "out"],
          [1180 + index * 30, { x, y: rest, r: 420 }, "in"],
        ],
      },
    ]),
  ),
};

function Curtain() {
  return (
    <>
      <path
        d="M-34 0H70V64Q62 68 54 64Q46 68 38 64Q30 68 22 64Q14 68 6 64Q-2 68 -10 64Q-18 68 -34 64Z"
        fill="#c94a57"
      />
      <path
        d="M54 4V62M38 4V62M22 4V62M6 4V62M-10 4V62"
        stroke="#a93643"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  );
}

function Popcorn() {
  return (
    <path
      d="M-3.500 1C-5.500 -2 -2 -4.500 0 -3C2 -5 5 -2.500 3.500 0C5 3 1.500 4.500 0 3C-2 4.500 -4.500 3.500 -3.500 1Z"
      fill="#fff3cf"
      stroke="#e6c354"
      strokeWidth=".9"
    />
  );
}

interface ViewerProps {
  name: string;
  at: readonly [x: number, y: number];
  neck: string;
  children: ReactNode;
}

function Viewer({ name, at: [x, y], neck, children }: ViewerProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Part is={name}>
        <path d="M-13 -16H13V16H-13Z" fill={neck} />
        {children}
      </Part>
      <path d="M-20 0V-10Q-20 -17 -13 -17H13Q20 -17 20 -10V0Z" fill="#a93643" />
      <path d="M-15 0V-8Q-15 -12.500 -11 -12.500H11Q15 -12.500 15 -8V0Z" fill="#c94a57" />
    </g>
  );
}

function jump(later: number): Act {
  return {
    1: [
      [1000 + later, {}],
      [1160 + later, { r: 4 }],
      [1500 + later, { r: 0 }],
    ],
    2: [
      [520 + later, {}],
      [640 + later, { y: -7, sy: 1.04 }, "out"],
      [840 + later, { y: 0, sy: 0.92 }, "in"],
      [960 + later, { y: -3, sy: 1 }],
      [1080 + later, { y: 0 }],
    ],
  };
}
