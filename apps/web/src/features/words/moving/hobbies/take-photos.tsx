import type { Acts, Key } from "./acting.ts";
import { Body, bodyActs } from "./body.tsx";
import { ChickHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** A chick takes a photo of a giraffe. Then the giraffe wants a better look, and the photo is all nose. */
export function TakePhotos() {
  return (
    <>
      <path d="M-70 -90H236V0H-70Z" fill="#d6ecf7" />
      <path d="M-70 -28Q20 -40 60 -30T130 -32T186 -28H236V0H-70Z" fill="#b9dca0" />
      <path d="M-70 -16H236V0H-70Z" fill="#9ccc82" />
      <ellipse cx="126" cy="-4" rx="21" ry="2.800" className="moving-shadow" />
      <Part is="giraffe" at={[126, -4]}>
        <g transform="scale(.8)">
          <path d="M-11 -24V-3M15 -24V-3" stroke="#dda24a" strokeWidth="6" strokeLinecap="round" />
          <path d="M-16 -24V-3M10 -24V-3" stroke="#f3c063" strokeWidth="6" strokeLinecap="round" />
          <path
            d="M-19 -1.500H-13M7 -1.500H13"
            stroke="#8a5a3a"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <Part is="giraffe-tail" at={[19, -34]}>
            <path
              d="M0 0Q7 4 6 14"
              fill="none"
              stroke="#dda24a"
              strokeWidth="2.600"
              strokeLinecap="round"
            />
            <circle cx="6" cy="16" r="2.800" fill="#8a5a3a" />
          </Part>
          <path
            d="M-20 -30C-20 -42 -8 -42 4 -41C16 -40 21 -36 20 -27C19 -19 8 -19 -4 -19S-20 -20 -20 -30Z"
            fill="#f3c063"
          />
          <path
            d="M-6 -39L2 -38L0 -31L-7 -32ZM8 -37L15 -34L13 -28L6 -30ZM-2 -28L6 -26L3 -21L-4 -22Z"
            fill="#c98a3c"
          />
          <Part is="neck" at={[-14, -34]}>
            <path d="M0 2L-3 -44" stroke="#f3c063" strokeWidth="11" strokeLinecap="round" />
            <path
              d="M-4 -4L2 -5L1 -11L-4 -10ZM-2 -16L3 -18L2 -24L-4 -22ZM-5 -28L1 -30L0 -36L-6 -34Z"
              fill="#c98a3c"
            />
            <path d="M5 0L2 -46" stroke="#a5653a" strokeWidth="2.600" strokeLinecap="round" />
            <Part is="giraffe-head" at={[-3, -46]}>
              <GiraffeHead />
            </Part>
          </Part>
        </g>
      </Part>
      <ellipse cx="46" cy="-4" rx="15" ry="2.400" className="moving-shadow" />
      <g transform="translate(0 -4) scale(.68)">
        <Body
          name="chick"
          coat="#fbd65c"
          shade="#e8b534"
          belly="#fde891"
          shoe="#ef8a34"
          head={
            <>
              <ChickHead />
              <path d="M-16.500 -7Q-15 -20 0 -20T16 -9Q0 -14 -16.500 -7Z" fill="#8a6bb0" />
              <path d="M-15 -8Q-26 -8 -26 -3Q-20 -5 -13 -6Z" fill="#74569a" />
            </>
          }
          tail={<path d="M2 -6L-10 -11L-7 -3L-12 1L2 3Z" fill="#e8b534" />}
          farHand={
            <g transform="rotate(92)">
              <Camera />
            </g>
          }
        />
      </g>
      <Part is="flash" at={[75, -50]}>
        <path
          d="M0 -22L5 -8L18 -15L10 -3L24 0L10 4L18 15L5 9L0 22L-5 9L-13 13L-8 3L-17 0L-8 -4L-13 -13L-5 -8Z"
          fill="#fffbe6"
        />
        <circle r="7" fill="#ffffff" />
      </Part>
      <Part is="photo-1" at={[62, -26]}>
        <path d="M-12 -14H12V14H-12Z" fill="#ffffff" stroke="#c4cfdd" strokeWidth="1" />
        <path d="M-9.500 -11.500H9.500V7H-9.500Z" fill="#a9d8f0" />
        <path d="M-9.500 1H9.500V7H-9.500Z" fill="#9ccc82" />
        <path d="M-2 6V1M5 6V1M-3 1V-6" stroke="#f3c063" strokeWidth="3" strokeLinecap="round" />
        <path d="M-4.500 -1Q0 -3 5 -1.500Q8 0 6.500 3H-4.500Z" fill="#f3c063" />
        <path d="M-3 -9V-11M0 -9V-10.800" stroke="#8a5a3a" strokeWidth="1.300" />
        <ellipse cx="-4" cy="-7" rx="4.600" ry="2.800" fill="#f3c063" />
        <ellipse cx="-7" cy="-6.200" rx="2" ry="1.900" fill="#fbe0ae" />
        <circle cx="-3" cy="-7.600" r=".900" fill="#33201c" />
        <path d="M-4 -3H-2V-1H-4ZM0 -1H2.500V1H0ZM4 0H6V2H4Z" fill="#c98a3c" />
      </Part>
      <Part is="photo-2" at={[62, -26]}>
        <path d="M-15 -27H15V15H-15Z" fill="#ffffff" stroke="#c4cfdd" strokeWidth="1" />
        <path d="M-12 -24H12V9H-12Z" fill="#a9d8f0" />
        <path d="M-10 -14H10L12 9H-12Z" fill="#f3c063" />
        <path
          d="M-3.500 -13.500V-20M3.500 -13.500V-20"
          stroke="#c98a3c"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
        <circle cx="-3.500" cy="-20.500" r="2" fill="#8a5a3a" />
        <circle cx="3.500" cy="-20.500" r="2" fill="#8a5a3a" />
        <circle cx="-7.500" cy="-10" r="2.200" fill="#33201c" />
        <circle cx="7.500" cy="-10" r="2.200" fill="#33201c" />
        <circle cx="-7" cy="-10.700" r=".7" fill="#ffffff" />
        <circle cx="8" cy="-10.700" r=".7" fill="#ffffff" />
        <path d="M-12 4C-14 -7 -6 -8 0 -7.500C6 -8 14 -7 12 4V9H-12Z" fill="#fbe0ae" />
        <path
          d="M-4 -2V-1.500M4 -2V-1.500"
          stroke="#8a5a3a"
          strokeWidth="3.200"
          strokeLinecap="round"
        />
        <path
          d="M-7 4.500Q0 8.500 7 4.500"
          fill="none"
          stroke="#8a5a3a"
          strokeWidth="1.800"
          strokeLinecap="round"
        />
      </Part>
    </>
  );
}

const flashes = (at: number): readonly Key[] => [
  [at, {}],
  [at + 1, { o: 1, sx: 0.4, sy: 0.4 }],
  [at + 90, { sx: 0.7, sy: 0.7 }, "out"],
  [at + 220, { o: 0, sx: 0.8, sy: 0.8 }],
];

export const takePhotosActs: Acts = {
  ...bodyActs(
    "chick",
    { x: 62, nearArm: [-40, -60], farArm: [-72, -20], nearLeg: [8, 0], farLeg: [-10, 2] },
    [
      [
        300,
        {
          lean: -8,
          head: 4,
          nearArm: [-64, -44],
          farArm: [-88, -14],
          nearLeg: [20, 22],
          farLeg: [-20, 26],
        },
      ],
      [620, {}],
      [680, { lean: -11 }, "out"],
      [840, { lean: -7 }],
      [1100, {}],
      [
        1450,
        {
          lean: 2,
          head: 8,
          nearArm: [-84, 10],
          farArm: [-30, -30],
          nearLeg: [8, 0],
          farLeg: [-10, 2],
        },
      ],
      [1750, { lean: 0 }],
    ],
    [
      [
        240,
        {
          lean: -6,
          head: 2,
          nearArm: [-64, -44],
          farArm: [-84, -14],
          nearLeg: [14, 12],
          farLeg: [-14, 14],
        },
      ],
      [860, {}],
      [920, { lean: -12, x: 60 }, "out"],
      [1100, { lean: -10 }],
      [
        1450,
        {
          lean: 0,
          head: 10,
          nearArm: [-84, 10],
          farArm: [-30, -30],
          nearLeg: [8, 0],
          farLeg: [-10, 2],
        },
      ],
      [1650, { head: 2 }],
      [1900, { head: 8 }],
    ],
  ),
  flash: { 0: { o: 0, sx: 0.4, sy: 0.4 }, 1: flashes(620), 2: flashes(860) },
  "photo-1": {
    0: { o: 0, sx: 0.2, sy: 0.2 },
    1: [
      [1000, {}],
      [1001, { o: 1 }],
      [1200, { sx: 0.7, sy: 0.7, y: 4 }, "out"],
      [1480, { x: 8, y: -4, sx: 1.05, sy: 1.05, r: 8 }, "over"],
      [1750, { r: 5 }],
    ],
    2: [[200, { o: 0 }]],
  },
  "photo-2": {
    0: { o: 0, sx: 0.2, sy: 0.2 },
    1: [],
    2: [
      [1200, {}],
      [1201, { o: 1 }],
      [1500, { x: 7, y: -4, sx: 1.15, sy: 1.15, r: 7 }, "over"],
      [1900, { r: 4 }],
    ],
  },
  neck: {
    0: { r: 4 },
    1: [
      [400, { r: -2 }],
      [620, {}],
      [900, { r: 5 }],
      [1500, { r: 0 }],
    ],
    2: [
      [260, { r: 6 }],
      [700, { r: -70 }, "over"],
      [1000, {}],
      [1500, { r: -6 }],
      [1900, { r: 0 }],
    ],
  },
  "giraffe-head": {
    1: [
      [400, { r: -8 }],
      [1000, {}],
      [1500, { r: -20 }],
    ],
    2: [
      [260, { r: 4 }],
      [700, { r: 58 }],
      [1000, {}],
      [1500, { r: -14 }],
      [1900, { r: -20 }],
    ],
  },
  "giraffe-eye": {
    1: [
      [690, {}],
      [740, { sy: 0.1 }],
      [900, { sy: 0.1 }],
      [960, { sy: 1 }],
    ],
    2: [
      [930, {}],
      [980, { sy: 0.1 }],
      [1080, { sy: 1 }],
    ],
  },
  "giraffe-tail": {
    1: [
      [300, { r: 20 }],
      [700, { r: -10 }],
      [1200, { r: 16 }],
      [1700, { r: 0 }],
    ],
    2: [
      [400, { r: 20 }],
      [900, { r: -12 }],
      [1500, { r: 0 }],
    ],
  },
  giraffe: {
    1: [
      [400, { sy: 1.03 }],
      [900, { sy: 1 }],
    ],
  },
};

function GiraffeHead() {
  return (
    <>
      <path d="M2 -7V-15M7 -6L9 -14" stroke="#c98a3c" strokeWidth="2.800" strokeLinecap="round" />
      <circle cx="2" cy="-15.500" r="2.400" fill="#8a5a3a" />
      <circle cx="9" cy="-14.500" r="2.400" fill="#8a5a3a" />
      <path d="M8 -4Q16 -8 19 -3Q14 2 8 0Z" fill="#dda24a" />
      <path
        d="M10 -4C10 -11 -2 -12 -8 -7L-19 -1C-25 3 -22 10 -15 9L2 7C8 6 10 2 10 -4Z"
        fill="#f3c063"
      />
      <path
        d="M-13 -4.300L-19 -1C-25 3 -22 10 -15 9L-9 8.200C-6 4 -8 -2 -13 -4.300Z"
        fill="#fbe0ae"
      />
      <ellipse cx="-18" cy="1.500" rx="1.200" ry="1.600" fill="#8a5a3a" />
      <path
        d="M-18 6Q-13 7 -10 4.500"
        fill="none"
        stroke="#8a5a3a"
        strokeWidth="1.500"
        strokeLinecap="round"
      />
      <Part is="giraffe-eye" at={[-1, -3]}>
        <ellipse rx="2.600" ry="3.200" fill="#33201c" />
        <circle cx="-.800" cy="-1.200" r="1" fill="#ffffff" />
      </Part>
    </>
  );
}

function Camera() {
  return (
    <>
      <path
        d="M-9 -16H-4L-2 -21H6L8 -16H9Q11 -16 11 -14V3Q11 5 9 5H-9Q-11 5 -11 3V-14Q-11 -16 -9 -16Z"
        fill="#4a5670"
      />
      <path d="M-11 -11H11V0H-11Z" fill="#33425c" />
      <path d="M11 -13H17Q18.500 -13 18.500 -11.500V.500Q18.500 2 17 2H11Z" fill="#6b7a96" />
      <path d="M18.500 -10.500Q21.500 -5.500 18.500 -.500Z" fill="#8fd3f0" />
      <path d="M-3 -24H6V-20.500H-3Z" fill="#fbe9a8" />
      <circle cx="-7" cy="-17" r="1.800" fill="#d9543f" />
    </>
  );
}
