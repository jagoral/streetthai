import { again, type Act, type Acts } from "../hobbies/acting.ts";
import { CatHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";

/** It rains on a cat that does not like it. Then the cat puts up an umbrella, and the cloud comes under it. */
export function Rain() {
  return (
    <>
      <Part is="puddle" at={[84, -4]}>
        <ellipse rx="48" ry="3.600" fill="#8fc6ea" />
        <path
          d="M-32 -.500H-18M10 1H28"
          stroke="#d6ecfa"
          strokeWidth="1.600"
          strokeLinecap="round"
        />
      </Part>
      <Part is="umbrella" at={[104, -10]}>
        <path d="M0 2V-66" stroke="#7d5238" strokeWidth="3" strokeLinecap="round" />
        <path d="M0 2Q0 7 5 6" fill="none" stroke="#7d5238" strokeWidth="3" strokeLinecap="round" />
        <Part is="canopy" at={[0, -66]}>
          <path
            d="M-44 12C-42 -4 -22 -9 0 -9S42 -4 44 12Q37 7 29.500 12Q22 7 14.700 12Q7 7 0 12Q-7 7 -14.700 12Q-22 7 -29.500 12Q-37 7 -44 12Z"
            fill="#8c6bb1"
          />
          <path
            d="M-14.700 12Q-14 -4 0 -9Q14 -4 14.700 12Q7 7 0 12Q-7 7 -14.700 12Z"
            fill="#b79bd6"
          />
        </Part>
      </Part>
      <Part is="sky" at={[84, -65]}>
        {drops.map((x, index) => (
          <g key={x} transform={`translate(${x} 12)`}>
            <Part is={`drop-${index}`}>
              <path d="M0 -6C4.600 0 3.800 5.600 0 5.600S-4.600 0 0 -6Z" fill="#5fb0e5" />
            </Part>
          </g>
        ))}
        <path
          d="M-34 11C-47 11 -47 -4 -35 -5C-34 -15 -18 -18 -11 -11C-3 -19 16 -17 18 -8C26 -14 39 -7 36 1C44 3 42 11 34 11Z"
          fill="#8b9cb8"
        />
        <path d="M-34 11C-40 11 -43 7 -42 3C-30 6 20 7 41 5C41 9 38 11 34 11Z" fill="#75869f" />
      </Part>
      <g transform="translate(84 -4)">
        <path
          d="M-10 -3C-24 -1 -28 -10 -24 -16"
          fill="none"
          stroke="#d9924a"
          strokeWidth="5.500"
          strokeLinecap="round"
        />
        <path d="M-14 0C-16 -16 -10 -25 0 -25S16 -16 14 0Z" fill="#f0b368" />
        <path
          d="M-12 -10H-6.500M-12 -5H-7"
          stroke="#d9924a"
          strokeWidth="2.200"
          strokeLinecap="round"
        />
        <path d="M-2 0V-7M6 0V-7" stroke="#d9924a" strokeWidth="1.600" strokeLinecap="round" />
      </g>
      <Part is="head" at={[86, -28]}>
        <g transform="translate(0 -9) scale(.86)">
          <CatHead />
          <Part is="stern">
            <CatHead isStern />
          </Part>
        </g>
      </Part>
      <Part is="arm" at={[94, -20]}>
        <path d="M0 0L10 2" stroke="#f0b368" strokeWidth="6.500" strokeLinecap="round" />
      </Part>
    </>
  );
}

const drops = [-39, 27, -28, 36, -20, 21, -34, 31, -24, 39] as const;

export const rainActs: Acts = {
  sky: {
    0: { x: 24 },
    1: [[300, { x: 0 }, "out"]],
    2: [
      [300, {}],
      [640, { x: -50, sx: 0.5, sy: 0.56 }],
      [800, { x: -50, y: 9 }],
      [1160, { x: 0, y: 8 }, "inOut"],
      [1400, { x: 0, y: 8 }],
    ],
  },
  ...Object.fromEntries(drops.map((_, index) => [`drop-${index}`, falls(index)])),
  puddle: {
    0: { o: 0, sx: 0.3 },
    1: [
      [500, { o: 1 }],
      [1500, { sx: 1 }],
    ],
  },
  head: {
    1: [
      [500, { y: 1 }],
      [1000, { y: 3, r: 3 }],
      [1500, { y: 4, r: 3 }],
    ],
    2: [
      [400, { y: 0, r: 0 }],
      [1160, {}],
      [1420, { y: 4, r: 3 }],
    ],
  },
  stern: {
    0: { o: 0 },
    1: [
      [700, {}],
      [701, { o: 1 }],
    ],
    2: [
      [440, { o: 0 }],
      [1380, {}],
      [1381, { o: 1 }],
    ],
  },
  umbrella: {
    0: { o: 0, y: 30 },
    2: [
      [200, {}],
      [201, { o: 1 }],
      [440, { y: 0 }, "out"],
    ],
  },
  canopy: {
    0: { sx: 0.1, sy: 1.6 },
    2: [
      [400, {}],
      [640, { sx: 1, sy: 1 }, "over"],
    ],
  },
  arm: {
    0: { o: 0 },
    2: [
      [200, {}],
      [201, { o: 1 }],
    ],
  },
};

function falls(index: number): Act {
  const late = (index * 97) % 300;
  const rest = 8 + ((index * 23) % 40);
  return {
    0: { o: 0 },
    1: [
      ...again(
        3,
        400,
        [
          [late, { y: 0 }, "hold"],
          [late + 1, { o: 1 }],
          [late + 380, { y: 52 }, "linear"],
        ],
        260,
      ),
      [1462 + late, { y: 0 }, "hold"],
      [1500 + late + rest * 5, { y: rest }, "linear"],
    ],
    2: [
      [300, { o: 0 }],
      [1200, { y: 0 }],
      [1201, { o: 1 }],
      ...again(
        2,
        300,
        [
          [1, { y: 0 }, "hold"],
          [290, { y: 34 }, "linear"],
        ],
        1201 + late / 2,
      ),
      [1802 + late / 2, { y: 0 }, "hold"],
      [1980 + late / 2, { y: rest * 0.6 }, "linear"],
    ],
  };
}
