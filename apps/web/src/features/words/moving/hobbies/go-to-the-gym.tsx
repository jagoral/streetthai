import type { Acts } from "./acting.ts";
import { Body, bodyActs, type Stance, type StanceKey } from "./body.tsx";
import { ChickHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** A chick lifts dumbbells at the mirror of the gym. Then it shows its muscles, and the mirror sees more of them. */
export function GoToTheGym() {
  return (
    <>
      <path d="M-70 -90H236V0H-70Z" fill="#e3e6f4" />
      <path d="M-70 -12H236V0H-70Z" fill="#8791ad" />
      <path d="M-70 -12H236V-9.500H-70Z" fill="#a3acc6" />
      <path d="M-2 -46H34M-2 -28H34" stroke="#6b7590" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 -52V-9M32 -52V-9" stroke="#6b7590" strokeWidth="3.600" strokeLinecap="round" />
      <g transform="translate(9 -52) scale(.8)">
        <Dumbbell colour="#d9663a" />
      </g>
      <g transform="translate(24 -52) scale(.8)">
        <Dumbbell colour="#d9663a" />
      </g>
      <g transform="translate(9 -34) scale(.95)">
        <Dumbbell colour="#3f6fb5" />
      </g>
      <g transform="translate(24 -34) scale(.95)">
        <Dumbbell colour="#3f6fb5" />
      </g>
      <path d="M6 -10C2 -20 18 -20 14 -10ZM20 -10C16 -20 32 -20 28 -10Z" fill="#33425c" />
      <rect x="94" y="-84" width="70" height="76" rx="4" fill="#c58a4d" />
      <clipPath id="gym-mirror">
        <rect x="97.500" y="-80.500" width="63" height="69" rx="2" />
      </clipPath>
      <g clipPath="url(#gym-mirror)">
        <rect x="97" y="-81" width="64" height="70" fill="#d3ecf6" />
        <path d="M96 -40L136 -84H152L96 -22ZM96 -12L161 -80V-66L108 -10Z" fill="#e6f6fb" />
        <path d="M96 -17H162V-10H96Z" fill="#a9c4d8" />
        <g transform="translate(170 -14) scale(-.76 .76)">
          <Part is="reflection">
            <Body
              name="mirror"
              coat="#fbd65c"
              shade="#e8b534"
              belly="#fde891"
              shoe="#ef8a34"
              shorts={["#d9663a", "#ffffff"]}
              head={
                <>
                  <ChickHead />
                  <Sweatband />
                </>
              }
              nearHand={<DumbbellFromItsEnd />}
              farHand={<DumbbellFromItsEnd />}
            />
          </Part>
        </g>
        <Part is="strong" at={[129, -13]}>
          <StrongChick />
        </Part>
      </g>
      <ellipse cx="62" cy="-5" rx="19" ry="2.600" className="moving-shadow" />
      <g transform="translate(0 -5) scale(.86)">
        <Body
          name="chick"
          coat="#fbd65c"
          shade="#e8b534"
          belly="#fde891"
          shoe="#ef8a34"
          shorts={["#d9663a", "#ffffff"]}
          head={
            <>
              <ChickHead />
              <Sweatband />
            </>
          }
          tail={<path d="M2 -6L-10 -11L-7 -3L-12 1L2 3Z" fill="#e8b534" />}
          nearHand={<DumbbellFromItsEnd />}
          farHand={<DumbbellFromItsEnd />}
        />
      </g>
    </>
  );
}

const down: Stance = {
  up: 0,
  lean: 0,
  head: 0,
  nearArm: [14, -14],
  farArm: [-16, -14],
  nearLeg: [10, 2],
  farLeg: [-12, 4],
};
const near: Stance = {
  lean: -4,
  head: -4,
  nearArm: [6, -148],
  farArm: [-16, -14],
  nearLeg: [12, 6],
  farLeg: [-14, 10],
};
const far: Stance = {
  lean: 4,
  head: 4,
  nearArm: [14, -14],
  farArm: [-20, -140],
  nearLeg: [12, 6],
  farLeg: [-14, 10],
};
const flex: Stance = {
  up: 0,
  lean: -3,
  head: -6,
  nearArm: [112, 30],
  farArm: [-112, -30],
  nearLeg: [14, 2],
  farLeg: [-16, 4],
};

const curls: readonly StanceKey[] = [
  [60, down],
  [330, near, "out"],
  [620, down],
  [880, far, "out"],
  [1160, down],
  [1420, near, "out"],
];
const shows: readonly StanceKey[] = [
  [260, down],
  [420, { ...down, nearLeg: [22, 34], farLeg: [-26, 40] }],
  [680, { ...flex, up: 3 }, "out"],
  [800, flex, "in"],
  [1240, { ...flex, head: 6 }],
  [1500, { ...flex, head: 4 }],
];

export const goToTheGymActs: Acts = {
  ...bodyActs("chick", { ...down, x: 72 }, curls, shows),
  ...bodyActs("mirror", { ...down, x: 52 }, curls, shows),
  reflection: {
    1: [],
    2: [
      [719, {}],
      [720, { o: 0 }],
    ],
  },
  strong: {
    0: { o: 0, sx: 0.7, sy: 0.85 },
    1: [],
    2: [
      [719, {}],
      [720, { o: 1 }],
      [900, { sx: 1.12, sy: 1.04 }, "over"],
      [1060, { sx: 1, sy: 1 }],
    ],
  },
  "strong-arm-left": {
    1: [],
    2: [
      [900, {}],
      [1080, { r: 10, sx: 1.12, sy: 1.12 }, "over"],
      [1260, { r: -6, sx: 1, sy: 1 }],
      [1500, { r: 6, sx: 1.12, sy: 1.12 }, "over"],
    ],
  },
  "strong-arm-right": {
    1: [],
    2: [
      [900, {}],
      [1080, { r: 10, sx: 1.12, sy: 1.12 }, "over"],
      [1260, { r: -6, sx: 1, sy: 1 }],
      [1500, { r: 6, sx: 1.12, sy: 1.12 }, "over"],
    ],
  },
};

function StrongChick() {
  return (
    <>
      <path d="M-5 -14V-2M5 -14V-2" stroke="#e8b534" strokeWidth="4.500" strokeLinecap="round" />
      <path d="M-11 0H-2Q-2 -4 -6 -4T-11 0ZM11 0H2Q2 -4 6 -4T11 0Z" fill="#ef8a34" />
      <path d="M-8 -22H8L10 -12H1L0 -15L-1 -12H-10Z" fill="#d9663a" />
      <Part is="strong-arm-left" at={[-15, -42]}>
        <StrongArm />
      </Part>
      <g transform="translate(15 -42) scale(-1 1)">
        <Part is="strong-arm-right">
          <StrongArm />
        </Part>
      </g>
      <path
        d="M-20 -44Q-17 -52 -7 -50H7Q17 -52 20 -44Q19 -32 9 -21H-9Q-19 -32 -20 -44Z"
        fill="#fbd65c"
      />
      <path
        d="M-15 -41Q-8 -34 0 -39Q8 -34 15 -41M0 -47V-24M-6 -32H6M-5.500 -27.500H5.500"
        fill="none"
        stroke="#d99a1e"
        strokeWidth="1.700"
        strokeLinecap="round"
      />
      <g transform="translate(1 -56) scale(-.58 .58)">
        <ChickHead />
        <Sweatband />
      </g>
    </>
  );
}

function StrongArm() {
  return (
    <>
      <path d="M-13 -2L-11 -15" stroke="#e8b534" strokeWidth="8" strokeLinecap="round" />
      <circle cx="-11" cy="-18" r="4.600" fill="#fbd65c" />
      <path d="M2 -7C-3 -13 -12 -12 -16 -5C-19 2 -12 6 -6 4C-1 7 5 3 4 -2Z" fill="#fbd65c" />
      <path
        d="M-13 -5Q-8 -10 -4 -5"
        fill="none"
        stroke="#d99a1e"
        strokeWidth="1.600"
        strokeLinecap="round"
      />
    </>
  );
}

function Sweatband() {
  return (
    <path d="M-15.800 -5Q0 -11 15.800 -5L14.500 -9.500Q0 -15.500 -14 -9.500Z" fill="#d9543f" />
  );
}

interface DumbbellProps {
  colour: string;
}

function Dumbbell({ colour }: DumbbellProps) {
  return (
    <>
      <path d="M-6 0H6" stroke="#9aa6ba" strokeWidth="2.600" />
      <rect x="-9.500" y="-5.500" width="5" height="11" rx="1.800" fill={colour} />
      <rect x="4.500" y="-5.500" width="5" height="11" rx="1.800" fill={colour} />
    </>
  );
}

function DumbbellFromItsEnd() {
  return (
    <>
      <circle cy="1" r="7" fill="#33425c" />
      <circle cy="1" r="4.500" fill="#5f6d8c" />
      <circle cy="1" r="1.800" fill="#c7d0df" />
    </>
  );
}
