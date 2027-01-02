import { again, type Acts, type Key } from "../hobbies/acting.ts";
import { Part } from "../hobbies/part.tsx";
import { SideDog } from "./side-dog.tsx";

/** A dog can hardly stand, and its legs give way. Then a snail walks over it, and the dog lets it. */
export function Tired() {
  return (
    <>
      <Part is="shadow" at={[74, -1.5]}>
        <ellipse rx="42" ry="3" className="moving-shadow" />
      </Part>
      <Part is="dog" at={[74, -2]}>
        <SideDog
          face={
            <>
              <Part is="lids" at={[8.5, -3]}>
                <path
                  d="M-9.500 0C-9.500 -5.600 -2.500 -5.600 -2.500 0ZM2.500 0C2.500 -5.600 9.300 -5.600 9.300 0Z"
                  fill="#8a6248"
                />
                <path
                  d="M-9.500 .800L-2.500 -.300M2.500 -.300L9.300 .800"
                  stroke="#33201c"
                  strokeWidth="1.500"
                  strokeLinecap="round"
                />
              </Part>
              <Part is="tongue" at={[12, 8.5]}>
                <path d="M-4.500 -1H4.500V9Q4.500 14 0 14T-4.500 9Z" fill="#ef7f86" />
                <path d="M0 0V8" stroke="#d2606a" strokeWidth="1.300" strokeLinecap="round" />
              </Part>
            </>
          }
        />
      </Part>
      <Part is="snail" at={[0, -2]}>
        <path d="M-13 0Q-14 -3 -8 -3H8Q11 -3 12 -9Q17 -11 17 -5Q17 0 11 0Z" fill="#d9c08a" />
        <path
          d="M13 -9L12 -15M16 -9L18 -14"
          stroke="#d9c08a"
          strokeWidth="1.800"
          strokeLinecap="round"
        />
        <circle cx="12" cy="-15.500" r="1.700" fill="#33201c" />
        <circle cx="18" cy="-14.500" r="1.700" fill="#33201c" />
        <circle cx="-2" cy="-10" r="8.500" fill="#b5654a" />
        <path
          d="M-2 -10Q1 -13 2.500 -9.500T-3 -5T-7 -11T1 -16"
          fill="none"
          stroke="#e39a78"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </Part>
    </>
  );
}

const breaths = (from: number, times: number): Key[] =>
  again(
    times,
    600,
    [
      [280, { sy: 1.04 }],
      [600, { sy: 1 }],
    ],
    from,
  );

export const tiredActs: Acts = {
  dog: {
    1: [
      [160, { x: 2 }],
      [360, { x: -3 }],
      [560, { x: 3 }],
      [720, { x: 0 }],
      [960, { y: 13 }, "in"],
      [1030, { sy: 0.9 }],
      [1150, { sy: 1 }],
      ...breaths(1150, 1),
    ],
    2: breaths(0, 4),
  },
  head: {
    1: [
      [300, { r: 16, y: 6 }],
      [500, { r: 10, y: 4 }],
      [720, { r: 20, y: 9 }],
      [980, { r: 6, y: 16, x: 5 }, "in"],
      [1100, { y: 13 }],
      [1200, { y: 16 }],
    ],
  },
  tail: {
    1: [
      [420, { r: -62 }],
      [720, {}],
      [1000, { r: -82 }],
    ],
  },
  "back-near": splays(78),
  "back-far": splays(70),
  "front-near": splays(-78),
  "front-far": splays(-70),
  shadow: {
    1: [
      [720, {}],
      [960, { sx: 1.3 }],
    ],
  },
  lids: {
    0: { o: 0 },
    1: [
      [200, {}],
      [201, { o: 1 }],
    ],
  },
  tongue: {
    0: { o: 0, sy: 0.4 },
    1: [
      [300, {}],
      [301, { o: 1 }],
      [480, { sy: 0.9 }],
      [720, {}],
      [980, { sy: 0.55 }],
    ],
  },
  snail: {
    0: { x: 14, o: 0 },
    2: [
      [160, { o: 1 }],
      [420, { x: 20, r: -10 }],
      [800, { x: 32, y: -22, r: -50 }],
      [1020, { x: 47, y: -29, r: 0 }],
      [2200, { x: 74, y: -29 }, "linear"],
    ],
  },
};

function splays(r: number) {
  return {
    1: [
      [240, { r: r / 12 }],
      [480, { r: r / -12 }],
      [720, { r: r / 8 }],
      [960, { r }, "in"],
    ],
  } as const;
}
