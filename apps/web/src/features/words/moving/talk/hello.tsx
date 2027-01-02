import { again, type Acts, type Key } from "../hobbies/acting.ts";
import { CatHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";
import { SideElephant } from "./side-elephant.tsx";

/** An elephant waves with its trunk, and a cat waves back. Then they shake hands, and the cat hops with each shake. */
export function Hello() {
  return (
    <>
      <ellipse cx="46" cy="-1.500" rx="42" ry="3.200" className="moving-shadow" />
      <Part is="cat-shadow" at={[138, -1.5]}>
        <ellipse rx="19" ry="2.600" className="moving-shadow" />
      </Part>
      <g transform="translate(4 -2) scale(.86)">
        <SideElephant />
      </g>
      <Part is="cat" at={[138, -2]}>
        <g transform="scale(-.76 .76)">
          <path
            d="M-12 -4C-24 0 -30 -6 -27 -13"
            fill="none"
            stroke="#d9924a"
            strokeWidth="6.500"
            strokeLinecap="round"
          />
          <path d="M-17 0C-20 -22 -12 -36 0 -36S19 -22 17 0Z" fill="#f0b368" />
          <ellipse cx="6" cy="-14" rx="8" ry="12" fill="#fdf0d8" />
          <Part is="wave" at={[-12, -25]}>
            <path d="M0 0L-14 -9" stroke="#d9924a" strokeWidth="9" strokeLinecap="round" />
            <circle cx="-16" cy="-11" r="6.500" fill="#d9924a" />
            <circle cx="-16" cy="-11" r="4.600" fill="#fdf0d8" />
          </Part>
          <Part is="head" at={[2, -34]}>
            <g transform="translate(2 -13) scale(1.060)">
              <CatHead />
            </g>
          </Part>
          <Part is="hand" at={[10, -18]}>
            <path d="M0 0L19 -4" stroke="#d9924a" strokeWidth="9" strokeLinecap="round" />
            <circle cx="21" cy="-4" r="6.200" fill="#d9924a" />
            <circle cx="21" cy="-4" r="4.400" fill="#fdf0d8" />
          </Part>
        </g>
      </Part>
    </>
  );
}

const up = -88;

export const helloActs: Acts = {
  trunk: {
    1: [
      [300, { r: up }, "over"],
      ...again(
        4,
        320,
        [
          [160, { r: up - 18 }],
          [320, { r: up }],
        ],
        300,
      ),
      [1760, { r: up - 16 }],
    ],
    2: [[420, { r: -24 }], ...shakes({ r: -24 }, { r: -34 })],
  },
  ear: {
    1: [
      [400, { r: 10 }],
      [800, { r: -6 }],
      [1200, { r: 10 }],
      [1600, { r: 0 }],
    ],
  },
  wave: {
    0: { r: -96, o: 0 },
    1: [
      [260, {}],
      [261, { o: 1 }],
      [480, { r: 14 }, "over"],
      ...again(
        4,
        280,
        [
          [140, { r: -22 }],
          [280, { r: 14 }],
        ],
        480,
      ),
    ],
    2: [
      [260, { r: -96 }],
      [261, { o: 0 }],
    ],
  },
  hand: {
    0: { r: 70, o: 0 },
    2: [[160, {}], [161, { o: 1 }], [420, { r: 0 }], ...shakes({ r: 0 }, { r: -8 })],
  },
  cat: {
    2: [[420, {}], ...shakes({ y: 0 }, { y: -7 })],
  },
  "cat-shadow": {
    2: [[420, {}], ...shakes({ sx: 1 }, { sx: 0.8 })],
  },
};

/** What holds the other one goes up and down with it, three times. */
function shakes(low: Key[1], high: Key[1]): Key[] {
  return again(
    3,
    380,
    [
      [190, high, "out"],
      [380, low, "in"],
    ],
    500,
  );
}
