import { again, type Act, type Acts } from "../hobbies/acting.ts";
import { Body, bodyActs } from "../hobbies/body.tsx";
import { MouseHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";
import { SideElephant } from "./side-elephant.tsx";

/** An elephant eats a chilli, turns red and blows fire. Then a mouse holds a cob of corn into the fire. */
export function Spicy() {
  return (
    <>
      <ellipse cx="46" cy="-1.500" rx="40" ry="3" className="moving-shadow" />
      <ellipse cx="111" cy="-1.500" rx="18" ry="2.200" className="moving-shadow" />
      <g transform="translate(6 -2) scale(.86)">
        <SideElephant>
          <Part is="red">
            <Part is="trunk" at={[14, 2]}>
              <path
                d="M-5 -2C9 -1 12 8 11 17C10 24 16 26 20 22"
                fill="none"
                stroke="#d9543f"
                strokeWidth="10.500"
                strokeLinecap="round"
              />
              <path
                d="M7.500 7L13.500 5.500M8 12.500H14M7.500 18L13.500 19"
                stroke="#b94632"
                strokeWidth="1.400"
                strokeLinecap="round"
              />
            </Part>
            <Part is="ear" at={[-5, -4]}>
              <path d="M2 -8C-11 -17 -24 -6 -20 9C-16 20 -3 18 3 9Z" fill="#b94632" />
              <path d="M-1 -4C-10 -10 -19 -1 -16 8C-13 15 -4 13 0 7Z" fill="#f0998a" />
            </Part>
            <path
              d="M-14 0C-14 -13 -6 -19 4 -19S21 -11 21 0S14 15 4 15S-14 11 -14 0Z"
              fill="#d9543f"
            />
            <ellipse cx="7" cy="-2.500" rx="3.200" ry="4" fill="#33201c" />
            <circle cx="8.200" cy="-4" r="1.200" fill="#ffffff" />
            <ellipse cx="16" cy="-2.500" rx="2.800" ry="3.800" fill="#33201c" />
            <circle cx="17" cy="-4" r="1.100" fill="#ffffff" />
            <path d="M13 9C14 14 18 16 22 14C20 11 19 9 18 7Z" fill="#fff6e0" />
            <ellipse cx="8.500" cy="9" rx="3.600" ry="2.600" fill="#33201c" />
          </Part>
        </SideElephant>
      </g>
      <path d="M95 -6H127Q124 -1 117 -1H105Q98 -1 95 -6Z" fill="#c9d6e8" />
      <path d="M94.500 -5.200H127.500" stroke="#8fa3bd" strokeWidth="3.600" strokeLinecap="round" />
      <path d="M95 -6.200H127" stroke="#ffffff" strokeWidth="2.400" strokeLinecap="round" />
      <g transform="translate(106 -14) rotate(-14)">
        <Chilli />
      </g>
      <g transform="translate(117 -14) rotate(12)">
        <Chilli />
      </g>
      <Part is="eaten" at={[112, -18]}>
        <Chilli />
      </Part>
      <Part is="fire" at={[114, -50]}>
        <path
          d="M0 -3C10 -14 18 -10 24 -16C26 -10 34 -12 46 -4C38 -3 40 3 32 3C30 10 20 6 16 11C12 6 4 7 0 3Z"
          fill="#f0642d"
        />
        <path
          d="M1 -2C9 -8 16 -6 21 -9C23 -5 28 -6 35 -2C28 -1 28 3 22 2C18 6 10 3 1 2Z"
          fill="#ffdc70"
        />
      </Part>
      <Part is="cook" at={[152, -1]}>
        <ellipse cy="-.500" rx="10" ry="1.800" className="moving-shadow" />
        <g transform="scale(-.42 .42)">
          <Body
            name="mouse"
            coat="#b5b8c8"
            shade="#9a9db0"
            belly="#e8e9f0"
            head={<MouseHead />}
            nearHand={
              <g transform="rotate(150)">
                <path d="M0 6V-30" stroke="#a5714a" strokeWidth="3.600" strokeLinecap="round" />
                <path d="M-8 -28C-10 -48 -6 -60 0 -62C6 -60 10 -48 8 -28Z" fill="#ffdc70" />
                <path
                  d="M-3 -30V-58M3 -30V-58M-8 -36H8M-8 -43H8M-7 -50H7"
                  stroke="#c98a2e"
                  strokeWidth="1.600"
                />
                <path
                  d="M-9 -24C-14 -34 -12 -40 -10 -42C-5 -36 -2 -30 0 -24C2 -30 5 -36 10 -42C12 -40 14 -34 9 -24Z"
                  fill="#6ea63c"
                />
              </g>
            }
          />
        </g>
      </Part>
      {corn.map(([x, y], index) => (
        <Part key={x} is={`corn-${index}`} at={[136, -48]}>
          <g transform={`rotate(${x * 7 + y})`}>
            <Popcorn />
          </g>
        </Part>
      ))}
    </>
  );
}

const corn = [
  [-22, -24],
  [-8, -29],
  [6, -27],
  [19, -22],
  [-15, -12],
  [13, -14],
] as const;

export const spicyActs: Acts = {
  ...bodyActs(
    "mouse",
    { nearArm: [-112, 0] },
    [[1, {}]],
    [
      [180, { nearLeg: [-20, 16], farLeg: [18, 12] }],
      [360, { nearLeg: [18, 12], farLeg: [-20, 16] }],
      [540, { nearLeg: [3, 0], farLeg: [-4, 2] }],
    ],
  ),
  trunk: {
    1: [
      [200, { r: 6 }],
      [480, { r: 52 }],
      [700, { r: 46 }],
      [960, { r: -66 }, "over"],
    ],
  },
  head: {
    1: [
      [200, { r: 8 }],
      [480, { r: -2 }],
      [700, { r: 4 }],
      [940, { r: -6 }, "over"],
      ...trembles(960, 1700),
    ],
    2: [...trembles(560, 1200), [1400, { x: 0 }]],
  },
  red: {
    0: { o: 0 },
    1: [
      [560, {}],
      [860, { o: 1 }],
    ],
  },
  eaten: {
    1: [
      [200, {}],
      [480, { x: -24, y: -26, r: -70 }],
      [500, { o: 0 }],
    ],
  },
  fire: {
    0: { o: 0, sx: 0.1, sy: 0.4 },
    1: [
      [940, {}],
      [941, { o: 1 }],
      [1120, { sx: 1.08, sy: 1.1 }, "out"],
      [1260, { sx: 0.9, sy: 0.9 }],
      [1400, { sx: 1.06, sy: 1.08 }],
      [1540, { sx: 0.92, sy: 0.94 }],
      [1700, { sx: 1, sy: 1 }],
    ],
    2: again(6, 260, [
      [130, { sx: 1.05, sy: 1.1 }],
      [260, { sx: 1, sy: 1 }],
    ]),
  },
  cook: {
    0: { x: 4, o: 0 },
    2: [
      [160, { o: 1 }],
      [540, { x: 0 }],
    ],
  },
  ...Object.fromEntries(
    corn.map(([x, y], index): [string, Act] => [
      `corn-${index}`,
      {
        0: { o: 0, sx: 0.3, sy: 0.3 },
        2: [
          [760 + index * 90, {}],
          [761 + index * 90, { o: 1 }],
          [1060 + index * 90, { x, y, sx: 1, sy: 1, r: 80 }, "out"],
          [1200 + index * 90, { y: y + 3 }],
        ],
      },
    ]),
  ),
};

function trembles(from: number, to: number) {
  return again(
    Math.round((to - from) / 100),
    100,
    [
      [50, { x: 0.8 }],
      [100, { x: -0.8 }],
    ],
    from,
  );
}

function Chilli() {
  return (
    <>
      <path d="M-3 -6C-5 2 -3 9 4 11C2 6 4 0 3 -6Q0 -9 -3 -6Z" fill="#c94531" />
      <path
        d="M0 -7Q0 -11 3 -12"
        fill="none"
        stroke="#4f9a45"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <path d="M-4 -6Q0 -10 4 -6Q0 -4.500 -4 -6Z" fill="#4f9a45" />
    </>
  );
}

function Popcorn() {
  const puffs = "M-5 3C-9 1 -7 -4 -4 -4C-4 -8 3 -9 4 -5C9 -6 9 1 6 2C5 6 -2 7 -5 3Z";
  return (
    <>
      <path d={puffs} transform="scale(1.220)" fill="#c98a2e" />
      <path d={puffs} fill="#fff4d6" />
      <path
        d="M-2.500 -1.500Q0 1.500 2.500 -.500"
        fill="none"
        stroke="#c98a2e"
        strokeWidth="1.100"
      />
    </>
  );
}
