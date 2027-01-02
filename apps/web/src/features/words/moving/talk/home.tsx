import { again, type Acts } from "../hobbies/acting.ts";
import { Part } from "../hobbies/part.tsx";

/** A snail carries a house for a shell, goes inside and puts the light on. Then it opens the roof and looks out. */
export function Home() {
  return (
    <>
      <ellipse cx="80" cy="-1.500" rx="50" ry="3" className="moving-shadow" />
      <Part is="way">
        <Part is="snail" at={[86, -2]}>
          <path
            d="M-52 0Q-50 -7 -36 -7H22Q29 -8 30 -20Q31 -34 42 -34T53 -20Q52 0 34 0Z"
            fill="#e0c48c"
          />
          <path
            d="M-50 -.500H34Q46 -.500 50 -9"
            fill="none"
            stroke="#c9a768"
            strokeWidth="2.400"
            strokeLinecap="round"
          />
          <path
            d="M37 -32L34 -44M46 -32L49 -44"
            stroke="#e0c48c"
            strokeWidth="3.400"
            strokeLinecap="round"
          />
          <Ball x={34} y={-46} />
          <Ball x={49} y={-46} />
          <path
            d="M42 -17Q46 -14 50 -18"
            fill="none"
            stroke="#33201c"
            strokeWidth="1.700"
            strokeLinecap="round"
          />
          <ellipse cx="38" cy="-20" rx="2.800" ry="1.900" fill="#e09a7c" />
        </Part>
        <Part is="house" at={[76, -5]}>
          <Part is="inside">
            <path d="M-31 -32H31V-50Z" fill="#6b4636" />
            <Part is="eyes" at={[16, -30]}>
              <path
                d="M-9 8C-10 -6 10 -6 9 8ZM-5 0L-7 -9M5 0L8 -10"
                fill="#e0c48c"
                stroke="#e0c48c"
                strokeWidth="3.400"
                strokeLinecap="round"
              />
              <Part is="look">
                <Ball x={-7} y={-9} />
                <Ball x={8} y={-10} />
              </Part>
            </Part>
          </Part>
          <path d="M-31 -33H31V-4H-31Z" fill="#fbe7c4" />
          <path d="M20 -33H31V-4H20Z" fill="#eed3a6" />
          <path d="M-34 -5H34V0H-34Z" fill="#a5714a" />
          <path d="M5 -5V-22Q5 -24 7 -24H18Q20 -24 20 -22V-5Z" fill="#4f8f7a" />
          <circle cx="17" cy="-13" r="1.400" fill="#ffdc70" />
          <path d="M-24 -26H-4V-11H-24Z" fill="#8fa3bd" />
          <Part is="light">
            <path d="M-24 -26H-4V-11H-24Z" fill="#ffdc70" />
          </Part>
          <path d="M-14 -26V-11M-24 -18.500H-4" stroke="#ffffff" strokeWidth="1.800" />
          <path
            d="M-24 -26H-4V-11H-24Z"
            fill="none"
            stroke="#a5714a"
            strokeWidth="2.200"
            strokeLinejoin="round"
          />
          <Part is="roof" at={[-32, -32]}>
            <g transform="translate(32 0)">
              <path d="M-43 3Q-30 -2 -20 -14L-8 -28H8L20 -14Q30 -2 43 3Z" fill="#d9543f" />
              <path d="M8 -28L20 -14Q30 -2 43 3H24Q16 -8 2 -28Z" fill="#b94632" />
              <path d="M-10 -28H10" stroke="#b94632" strokeWidth="4" strokeLinecap="round" />
            </g>
          </Part>
        </Part>
      </Part>
    </>
  );
}

export const homeActs: Acts = {
  way: {
    0: { x: -14 },
    1: [[420, { x: 0 }]],
  },
  house: {
    1: [
      [180, { r: -2 }],
      [360, { r: 2 }],
      [520, { r: 0 }],
      [860, {}],
      [960, { sx: 1.04, sy: 0.95, y: 3 }],
      [1160, { sx: 1, sy: 1 }, "over"],
    ],
  },
  snail: {
    1: [
      [500, {}],
      [880, { x: -24, sx: 0.5 }, "in"],
      [881, { o: 0 }],
    ],
  },
  light: {
    0: { o: 0 },
    1: [
      [1040, {}],
      [1100, { o: 1 }],
    ],
  },
  roof: {
    2: [
      [260, {}],
      [600, { r: -21 }, "over"],
      [1100, { r: -18 }],
      [1700, { r: -20 }],
    ],
  },
  inside: {
    0: { o: 0 },
    2: [
      [260, {}],
      [300, { o: 1 }],
    ],
  },
  eyes: {
    0: { y: 16 },
    2: [
      [360, {}],
      [700, { y: 0 }, "over"],
    ],
  },
  look: {
    2: [
      [700, {}],
      ...again(
        2,
        560,
        [
          [140, { x: -3 }],
          [280, {}],
          [420, { x: 3 }],
          [560, {}],
        ],
        700,
      ),
      [2000, { x: 0 }],
    ],
  },
};

interface BallProps {
  x: number;
  y: number;
}

function Ball({ x, y }: BallProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="5" fill="#ecd6a6" />
      <ellipse rx="2.700" ry="3.300" fill="#33201c" />
      <circle cx=".900" cy="-1.300" r="1" fill="#ffffff" />
    </g>
  );
}
