import type { Act, Acts } from "./acting.ts";
import { Body, bodyActs } from "./body.tsx";
import { BearHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** A bear tosses vegetables in a wok. Then a bee brings honey for it, and the bear is glad. */
export function Cook() {
  return (
    <>
      <path d="M-70 -90H236V0H-70Z" fill="#fdeee0" />
      <path
        d="M-70 -84H236M-70 -70H236M-70 -56H236M-70 -42H236M-12 -90V-30M10 -90V-30M32 -90V-30M54 -90V-30M76 -90V-30M98 -90V-30M120 -90V-30M142 -90V-30M164 -90V-30"
        stroke="#fff9f2"
        strokeWidth="1.800"
      />
      <path d="M8 -66H42" stroke="#a5714a" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M14 -65V-55M14 -55Q9 -50 14 -45Q19 -50 14 -55M25 -65V-52"
        stroke="#8a93a6"
        strokeWidth="2"
        fill="#a9b4c6"
      />
      <path d="M20.500 -52H29.500V-44H20.500Z" fill="#a9b4c6" />
      <path d="M36 -65V-54" stroke="#8a93a6" strokeWidth="2" />
      <circle cx="36" cy="-50" r="4.500" fill="#a9b4c6" />
      <g transform="translate(0 -2) scale(.72)">
        <Body
          name="bear"
          coat="#a06a48"
          shade="#7d5238"
          belly="#d9ae8a"
          head={
            <>
              <BearHead />
              <Hat />
              <Part is="glad" at={[8.5, -3.5]}>
                <path d="M-10 -5H9.500V5H-10Z" fill="#a06a48" />
                <path
                  d="M-9 1Q-6 -4 -3 1M3 1Q6 -4 9 1"
                  fill="none"
                  stroke="#33201c"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </Part>
            </>
          }
          worn={
            <>
              <path d="M-3 -20H10L12 8Q3 12 -7 8Z" fill="#ffffff" />
              <path d="M-3 -20Q3 -27 9 -20" fill="none" stroke="#ffffff" strokeWidth="2.400" />
              <path d="M-1 -3H8V3Q3.500 6 -1 3Z" fill="#dfe6f0" />
            </>
          }
          farHand={
            <Part is="turner">
              <path d="M0 0V15" stroke="#a5714a" strokeWidth="3" strokeLinecap="round" />
              <path d="M-5 14H5L6 25H-6Z" fill="#a9b4c6" />
              <circle r="3.900" fill="#7d5238" />
            </Part>
          }
        />
      </g>
      <g transform="translate(0 8)">
        <path d="M86 -28H236V0H86Z" fill="#7fb0a6" />
        <path d="M82 -31H236V-26H82Z" fill="#e9eef4" />
        <path d="M94 -20H128V-4H94ZM134 -20H168V-4H134Z" fill="#6a9b91" />
        <path d="M104 -33H140" stroke="#4a5670" strokeWidth="4" strokeLinecap="round" />
        <Part is="fire" at={[122, -34]}>
          <path
            d="M-15 0C-20 -6 -12 -8 -12 -13C-7 -10 -7 -6 -5 -4C-5 -9 -1 -11 0 -15C4 -11 4 -7 5 -4C6 -8 9 -9 11 -13C14 -8 20 -5 15 0Z"
            fill="#f59a3c"
          />
          <path
            d="M-9 0C-11 -4 -7 -5 -7 -7C-3 -5 -2 -4 0 -7C3 -4 4 -4 7 -7C8 -4 11 -3 9 0Z"
            fill="#fde08a"
          />
        </Part>
        <Part is="pan" at={[122, -44]}>
          {foods.map(({ name, look: Look }) => (
            <Part key={name} is={name}>
              <Look />
            </Part>
          ))}
          <Part is="topping" at={[0, -10]}>
            <path
              d="M-18 1C-15 -4 -10 -5 -6 -2C-2 -7 5 -6 8 -2C12 -4 17 -2 18 2C15 1 14 5 11 5S9 2 6 2S3 7 0 7S-3 2 -6 2S-9 5 -12 5S-15 1 -18 1Z"
              fill="#f5a81c"
              opacity=".88"
            />
            <path
              d="M-11 -2Q-8 -3 -6 -1M1 -3Q4 -4 6 -2"
              fill="none"
              stroke="#fde3a0"
              strokeWidth="1.500"
              strokeLinecap="round"
            />
          </Part>
          <path d="M-25 -5H25Q22 11 0 11T-25 -5Z" fill="#4a5670" />
          <path d="M-25 -5H25" stroke="#6b7a96" strokeWidth="3" strokeLinecap="round" />
          <path d="M-24 -4L-44 -6" stroke="#2f3950" strokeWidth="4.500" strokeLinecap="round" />
        </Part>
        <Part is="steam" at={[122, -56]}>
          <path
            d="M-10 0Q-14 -6 -10 -11T-10 -21M8 0Q4 -6 8 -11T8 -21"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </Part>
      </g>
      <Part is="stream" at={[121, -55]}>
        <path d="M0 0V10" stroke="#f2a71b" strokeWidth="3" strokeLinecap="round" />
      </Part>
      <Part is="bee">
        <Part is="honey" at={[0, 10]}>
          <g transform="scale(.6)">
            <HoneyPot />
          </g>
        </Part>
        <Bee />
      </Part>
    </>
  );
}

const foods = [
  { name: "food-1", look: Pepper, x: -13, turn: 1 },
  { name: "food-2", look: Bean, x: -6, turn: -1 },
  { name: "food-3", look: Prawn, x: 1, turn: 1 },
  { name: "food-4", look: Egg, x: 8, turn: -1 },
  { name: "food-5", look: Bean, x: 14, turn: 1 },
  { name: "food-6", look: Pepper, x: 5, turn: -1 },
] as const;

export const cookActs: Acts = {
  ...bodyActs(
    "bear",
    {
      x: 89,
      nearArm: [-80, -20],
      farArm: [-128, -2],
      nearLeg: [6, 0],
      farLeg: [-8, 2],
    },
    [
      [220, { lean: 7, nearArm: [-70, -22], nearLeg: [8, 16], farLeg: [-10, 18] }],
      [360, { lean: -5, head: -8, nearArm: [-90, -20], nearLeg: [4, 0], farLeg: [-6, 0] }, "out"],
      [700, { lean: 0, nearArm: [-80, -20], farArm: [-140, -4] }],
      [
        960,
        {
          lean: 7,
          head: 0,
          nearArm: [-70, -22],
          nearLeg: [8, 16],
          farLeg: [-10, 18],
          farArm: [-120, 0],
        },
      ],
      [1100, { lean: -5, head: -8, nearArm: [-90, -20], nearLeg: [4, 0], farLeg: [-6, 0] }, "out"],
      [1500, { lean: 0, head: -4, nearArm: [-80, -20], farArm: [-128, -2] }],
      [1700, { head: 0 }],
    ],
    [
      [240, { lean: 5, head: -12, farArm: [-112, 0] }],
      [520, { lean: 1, head: -16, farArm: [-138, -4] }],
      [1040, { lean: 3, head: -6 }],
      [1220, { lean: 7, head: 0, nearArm: [-70, -22], nearLeg: [8, 16], farLeg: [-10, 18] }],
      [1360, { lean: -5, head: -8, nearArm: [-90, -20], nearLeg: [4, 0], farLeg: [-6, 0] }, "out"],
      [1780, { lean: 0, head: -4, nearArm: [-80, -20], farArm: [-128, -2] }],
    ],
  ),
  bee: {
    0: { x: 196, y: -77 },
    2: [
      [200, { x: 172, y: -63 }],
      [460, { x: 131, y: -71 }, "out"],
      [620, { y: -68 }],
      [820, { y: -71 }],
      [1020, { y: -68 }],
      [1260, { x: 156, y: -70 }],
      [1480, { x: 157, y: -66 }],
      [1700, { y: -70 }],
      [1900, { y: -68 }],
    ],
  },
  honey: {
    0: { r: 12 },
    2: [
      [440, { r: -10 }],
      [600, { r: -104 }],
      [980, { r: -112 }],
      [1240, { r: 0 }],
      [1420, { r: 10 }],
      [1700, { r: -4 }],
      [1900, { r: 0 }],
    ],
  },
  stream: {
    0: { sy: 0 },
    2: [
      [600, {}],
      [720, { sy: 1 }, "in"],
      [980, {}],
      [1080, { y: 10, sy: 0 }, "in"],
    ],
  },
  topping: {
    0: { sx: 0, sy: 0 },
    2: [
      [700, {}],
      [1060, { sx: 0.74, sy: 0.55 }, "out"],
      [1300, {}],
      [1500, { y: -7 }, "out"],
      [1740, { y: 0 }, "in"],
    ],
  },
  glad: {
    0: { o: 0 },
    2: [
      [660, {}],
      [700, { o: 1 }],
    ],
  },
  pan: {
    1: [
      [220, { y: 4 }],
      [360, { y: -5, r: -7 }, "out"],
      [600, { y: 0, r: 0 }],
      [820, {}],
      [880, { y: 2 }],
      [960, { y: 4 }],
      [1100, { y: -5, r: -7 }, "out"],
      [1400, { y: 0, r: 0 }],
      [1600, {}],
      [1660, { y: 2 }],
      [1740, { y: 0 }],
    ],
    2: [
      [1060, {}],
      [1220, { y: 4 }],
      [1360, { y: -5, r: -7 }, "out"],
      [1660, { y: 0, r: 0 }],
      [1780, { y: 2 }],
      [1860, { y: 0 }],
    ],
  },
  fire: {
    1: [
      [200, { sy: 1.2 }],
      [360, { sy: 0.8 }],
      [520, { sy: 1.5, sx: 1.1 }],
      [660, { sy: 0.7, sx: 1 }],
      [960, { sy: 0.8 }],
      [1200, { sy: 1.5, sx: 1.1 }],
      [1400, { sy: 0.7, sx: 1 }],
      [1700, { sy: 0.9 }],
    ],
    2: [
      [300, { sy: 0.8 }],
      [520, { sy: 1.6, sx: 1.15 }],
      [660, { sy: 0.7, sx: 1 }],
      [1200, { sy: 0.9 }],
      [1600, { sy: 0.7 }],
    ],
  },
  steam: {
    0: { o: 0.8 },
    1: [
      [300, { y: -6, o: 0 }],
      [820, { y: 4 }],
      [1000, { o: 0.8, y: 0 }],
      [1120, { o: 0 }],
      [1600, { y: 4 }],
      [1760, { o: 0.8, y: 0 }],
    ],
    2: [[200, { o: 0 }]],
  },
  turner: {
    1: [
      [400, { r: 14 }],
      [800, { r: -10 }],
      [1200, { r: 14 }],
      [1700, { r: 0 }],
    ],
    2: [
      [240, { r: -10 }],
      [520, { r: 12 }],
      [1700, { r: 0 }],
    ],
  },
  ...Object.fromEntries(foods.map(({ name, x, turn }, index) => [name, food(index, x, turn)])),
};

function Hat() {
  return (
    <>
      <path
        d="M-13 -13C-26 -16 -24 -31 -13 -29C-11 -38 9 -39 11 -30C22 -33 26 -17 13 -13Z"
        fill="#ffffff"
      />
      <path d="M-13.500 -18Q0 -23 13.500 -18V-11Q0 -16 -13.500 -11Z" fill="#e9eef4" />
    </>
  );
}

function HoneyPot() {
  return (
    <>
      <path d="M-9 -8C-14 -3 -14 8 -8 11H8C14 8 14 -3 9 -8Z" fill="#4f93bd" />
      <path d="M-9.500 -11H9.500V-7H-9.500Z" fill="#6aaed4" />
      <path
        d="M-8 -12.500Q0 -15 8 -12.500V-7Q8 -4 6 -4T4 -7V-8H1V-3Q1 -.500 -1 -.500T-3 -3V-8H-5V-6Q-5 -4 -6.500 -4T-8 -6Z"
        fill="#f2a71b"
      />
      <path d="M4 1L7.500 3V7L4 9L.5 7V3Z" fill="#fbd04e" />
    </>
  );
}

function Bee() {
  return (
    <>
      <path d="M0 4V-2" stroke="#33425c" strokeWidth="1.400" />
      <path
        d="M-2 -7C-9 -14 -4 -17 0 -8C3 -17 10 -14 3 -7Z"
        fill="#ffffff"
        stroke="#b9cfe0"
        strokeWidth=".900"
      />
      <ellipse cy="-3" rx="8" ry="5.600" fill="#fbd04e" />
      <path d="M1 -8.300V2.300M5 -7V1" stroke="#33425c" strokeWidth="2.200" />
      <circle cx="-4.500" cy="-4" r="1.300" fill="#33201c" />
      <path d="M-5 -8L-8 -12M-3 -8.500L-3.500 -13" stroke="#33425c" strokeWidth="1.100" />
    </>
  );
}

function Pepper() {
  return <path d="M-5 -2Q0 -5 5 -2L4 2Q0 -1 -4 2Z" fill="#e2582f" />;
}

function Bean() {
  return (
    <path
      d="M-6 0Q0 -3 6 0"
      fill="none"
      stroke="#5fa84a"
      strokeWidth="3.200"
      strokeLinecap="round"
    />
  );
}

function Prawn() {
  return (
    <>
      <path d="M-4 3C-7 -4 3 -8 6 -1C6 1 4 2 3 1C2 -2 -1 -1 0 3Z" fill="#f28d6b" />
      <path d="M-4 3L-7 6M-3 3L-2 7" stroke="#f28d6b" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function Egg() {
  return (
    <>
      <path
        d="M-7 1C-8 -4 -2 -5 1 -4C5 -5 8 -1 6 2C3 5 -5 5 -7 1Z"
        fill="#ffffff"
        stroke="#e8dcc4"
        strokeWidth=".8"
      />
      <circle r="2.500" fill="#f4b52e" />
    </>
  );
}

function food(index: number, x: number, turn: number): Act {
  const high = -23 - ((index * 7) % 13);
  const wide = x * 1.25;
  return {
    0: { x, y: -7 },
    1: [
      [330, {}],
      [560 + index * 14, { x: wide, y: high, r: turn * 200 }, "out"],
      [810 + index * 14, { x, y: -7, r: turn * 360 }, "in"],
      [1080, {}],
      [1330 + index * 14, { x: wide, y: high - 4, r: turn * 540 }, "out"],
      [1590 + index * 14, { x, y: -7, r: turn * 720 }, "in"],
    ],
    2: [
      [1330, {}],
      [1530 + index * 12, { x: x * 1.1, y: high + 12, r: turn * 900 }, "out"],
      [1750 + index * 12, { x, y: -7, r: turn * 1080 }, "in"],
    ],
  };
}
