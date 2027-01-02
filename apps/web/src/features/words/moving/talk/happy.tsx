import { again, type Acts } from "../hobbies/acting.ts";
import { Part } from "../hobbies/part.tsx";
import { SideDog } from "./side-dog.tsx";

/** A dog jumps and wags its tail. Then the tail turns so fast that it lifts the dog off the floor. */
export function Happy() {
  return (
    <>
      <Part is="shadow" at={[84, -1.5]}>
        <ellipse rx="40" ry="3" className="moving-shadow" />
      </Part>
      <Part is="dog" at={[84, -2]}>
        <SideDog
          rotor={
            <Part is="rotor" at={[-33, -36]}>
              <path
                d="M1 4Q-3 -6 -3 -18"
                fill="none"
                stroke="#8a6248"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <Part is="blade" at={[-3, -19]}>
                <ellipse rx="25" ry="5" fill="#8a6248" opacity=".3" />
                <path
                  d="M0 0L-20 -2.500M0 0L14 3"
                  stroke="#b08a6e"
                  strokeWidth="3.600"
                  strokeLinecap="round"
                />
              </Part>
            </Part>
          }
          face={
            <>
              <path d="M8 7.500Q14 9 18 7.500Q17 15 13 15T8 7.500Z" fill="#8e3b3f" />
              <path d="M10 11Q13 9 16 11Q15 15 13 15T10 11Z" fill="#ef7f86" />
              <ellipse cx="2.500" cy="-3" rx="4.400" ry="4.300" fill="#8a6248" />
              <ellipse cx="14.500" cy="-3" rx="3.600" ry="4" fill="#8a6248" />
              <path
                d="M-1 -2Q2.500 -7 6 -2M11.300 -2Q14.500 -7 17.700 -2"
                fill="none"
                stroke="#33201c"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <ellipse cx="14" cy="2" rx="3.800" ry="2.800" fill="#33201c" />
            </>
          }
        />
      </Part>
    </>
  );
}

export const happyActs: Acts = {
  dog: {
    1: again(3, 480, [
      [60, { sy: 0.94 }],
      [240, { y: -9, sy: 1.02, r: -3 }, "out"],
      [420, { y: 0, sy: 1, r: 0 }, "in"],
      [480, { sy: 0.97 }],
    ]).concat([[1520, { sy: 1 }]]),
    2: [
      [500, { sy: 0.95 }],
      [900, { y: -16, r: 7, sy: 1 }, "inOut"],
      [1250, { y: -11, r: 4 }],
      [1600, { y: -17, r: 7 }],
      [2000, { y: 0, r: 0 }, "in"],
      [2080, { sy: 0.94 }],
      [2200, { sy: 1 }],
    ],
  },
  shadow: {
    1: again(3, 480, [
      [240, { sx: 0.84 }],
      [420, { sx: 1 }],
    ]),
    2: [
      [500, {}],
      [900, { sx: 0.6 }],
      [1600, {}],
      [2000, { sx: 1 }],
    ],
  },
  tail: {
    1: again(9, 170, [
      [85, { r: 34 }],
      [170, { r: -24 }],
    ]),
    2: [
      ...again(3, 120, [
        [60, { r: 50 }],
        [120, { r: -50 }],
      ]),
      [361, { o: 0, r: 20 }],
      [1960, {}],
      [1961, { o: 1 }],
      [2080, { r: -20 }],
      [2200, { r: 14 }],
    ],
  },
  rotor: {
    0: { o: 0 },
    2: [
      [360, {}],
      [361, { o: 1 }],
      [1960, {}],
      [1961, { o: 0 }],
    ],
  },
  blade: {
    2: again(
      13,
      120,
      [
        [60, { sx: 0.7 }],
        [120, { sx: 1 }],
      ],
      360,
    ),
  },
  "front-near": paddles(-12),
  "front-far": paddles(9),
  "back-near": paddles(12),
  "back-far": paddles(-9),
  head: {
    1: again(3, 480, [
      [240, { r: -12 }],
      [480, { r: 2 }],
    ]).concat([[1620, { r: -10 }]]),
    2: [
      [600, { r: 6 }],
      [1100, { r: -4 }],
      [2200, { r: -10 }],
    ],
  },
};

function paddles(r: number) {
  return {
    2: [
      [560, {}],
      [900, { r }],
      [1250, { r: -r }],
      [1600, { r }],
      [1900, { r: 0 }],
    ],
  } as const;
}
