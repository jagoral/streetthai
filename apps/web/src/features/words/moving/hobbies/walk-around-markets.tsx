import type { ReactNode } from "react";
import { again, type Act, type Acts, type Key } from "./acting.ts";
import { BearHead, CatHead, RabbitHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** A dachshund walks past the stalls, and the sellers put its shopping on its long back. Then it buys more, and grows until there is room. */
export function WalkAroundMarkets() {
  return (
    <>
      <path d="M-70 -90H236V0H-70Z" fill="#fce7cf" />
      <path d="M-70 -14H236V0H-70Z" fill="#d9c3cf" />
      <path d="M-70 -14H236V-12H-70Z" fill="#e8d6df" />
      <path
        d="M-20 -80Q12 -72 44 -80T108 -80T172 -80T236 -80"
        fill="none"
        stroke="#a5714a"
        strokeWidth="1.200"
      />
      <g fill="#f4c23c">
        <circle cx="12" cy="-73" r="3" />
        <circle cx="76" cy="-73" r="3" />
        <circle cx="140" cy="-73" r="3" />
      </g>
      <g fill="#e2805a">
        <circle cx="44" cy="-77.500" r="3" />
        <circle cx="108" cy="-77.500" r="3" />
      </g>
      <Part is="stalls">
        <Stall x={-34} cloth="#e2584a" goods="#f0973c" more="#8cc06a" seller={<RabbitSeller />} />
        <Stall x={74} cloth="#3f8fc0" goods="#4f9a55" more="#e2584a" seller={<BearHead />} />
        <Stall x={182} cloth="#3f8f7a" goods="#f0b234" more="#a46bb8" seller={<CatHead />} />
        <Stall x={290} cloth="#e2805a" goods="#e2584a" more="#f4c23c" seller={<RabbitSeller />} />
        <Stall x={398} cloth="#8a6bb0" goods="#8cc06a" more="#f0973c" seller={<BearHead />} />
        <Stall x={506} cloth="#e2584a" goods="#f4c23c" more="#8cc06a" seller={<CatHead />} />
      </Part>
      <Part is="shadow" at={[122, -3]}>
        <ellipse cx="-42" rx="44" ry="3" className="moving-shadow" />
      </Part>
      <g transform="translate(82 -3) scale(.8)">
        <Part is="dog">
          <Part is="rear">
            <Part is="tail" at={[-46, -27]}>
              <path
                d="M2 1C-6 -2 -11 -9 -12 -18"
                fill="none"
                stroke="#a15e31"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </Part>
            <Part is="leg-2" at={[-33, -14]}>
              <Leg isFar />
            </Part>
          </Part>
          <Part is="leg-4" at={[29, -14]}>
            <Leg isFar />
          </Part>
          <Item name="melon" x={1}>
            <circle cy="-9" r="9.500" fill="#4f9a55" />
            <path
              d="M-5 -17Q-8 -9 -5 -1M0 -18.500V.500M5 -17Q8 -9 5 -1"
              fill="none"
              stroke="#a8d68a"
              strokeWidth="1.800"
            />
          </Item>
          <Item name="pineapple" x={18}>
            <path d="M-6 -7Q-6 -15 0 -15T6 -7T0 1T-6 -7Z" fill="#f0b234" />
            <path
              d="M-5 -11L4 -2M-5.500 -5L0 .500M0 -15L6 -8M5 -11L-4 -2M5.500 -5L0 .500M0 -15L-6 -8"
              stroke="#c9821f"
              strokeWidth="1"
            />
            <path d="M0 -14L-6 -21L-2 -20L0 -26L2 -20L6 -21Z" fill="#5aa35c" />
          </Item>
          <Item name="bananas" x={-14}>
            <path d="M5 -14C6 -4 0 2 -7 0C-8 -1 -7 -3 -6 -3C-1 -4 1 -8 2 -14Z" fill="#fbd04e" />
            <path d="M5 -14C9 -6 6 2 0 3C-1 2 -1 0 0 -1C4 -4 4 -9 2 -14Z" fill="#f0b234" />
            <path d="M2 -14L3.500 -17L5.500 -14Z" fill="#8a6b3a" />
          </Item>
          <Item name="basket" x={-29}>
            <path d="M-10 -9H10L7.500 1H-7.500Z" fill="#c9924f" />
            <path d="M-9.500 -5.500H9.500M-8.500 -2H8.500" stroke="#a5714a" strokeWidth="1.300" />
            <circle cx="-5" cy="-11" r="4" fill="#e2584a" />
            <circle cx="4" cy="-11.500" r="4.200" fill="#e2584a" />
          </Item>
          <Item name="flowers" x={-43}>
            <path d="M-5 1L-3 -9H3L5 1Z" fill="#8fc7e6" />
            <path d="M-3 -9L-6 -14M0 -9V-17M3 -9L6 -14" stroke="#5aa35c" strokeWidth="1.500" />
            <circle cx="-6" cy="-15" r="3.200" fill="#f29aa6" />
            <circle cy="-18" r="3.400" fill="#f4c23c" />
            <circle cx="6" cy="-15" r="3.200" fill="#a46bb8" />
          </Item>
          <Part is="rear">
            <path d="M-36 -37C-54 -37 -54 -11 -36 -11Z" fill="#c17742" />
            <path d="M-48 -17H-36V-11C-42 -11 -46 -13 -48 -17Z" fill="#b26a38" />
          </Part>
          <Part is="middle" at={[24, 0]}>
            <path d="M1 -37H-61V-11H1Z" fill="#c17742" />
            <path d="M1 -17H-61V-11H1Z" fill="#b26a38" />
          </Part>
          <path d="M24 -37H26C46 -37 46 -11 26 -11H24Z" fill="#c17742" />
          <path d="M24 -17H36C33 -13 30 -11 26 -11H24Z" fill="#b26a38" />
          <Part is="rear">
            <Part is="leg-1" at={[-37, -14]}>
              <Leg />
            </Part>
          </Part>
          <Part is="leg-3" at={[23, -14]}>
            <Leg />
          </Part>
          <Part is="head" at={[30, -31]}>
            <g transform="translate(-34 25) scale(.76)">
              <path d="M38 -40C42 -58 50 -74 64 -78L80 -57C72 -52 66 -38 58 -24Z" fill="#c17742" />
              <path
                d="M69 -85C82 -86 88 -78 96 -74L112 -68C118 -66 118 -58 111 -57L86 -55C75 -54 61 -56 59 -67C58 -78 61 -84 69 -85Z"
                fill="#c17742"
              />
              <path
                d="M84 -64C94 -65 104 -62 114 -60C113 -58 112 -57 110 -57L86 -55C78 -55 78 -63 84 -64Z"
                fill="#efc48c"
              />
              <ellipse cx="113" cy="-66" rx="4.800" ry="4.200" fill="#33201c" />
              <path
                d="M90 -60C96 -58 102 -58.500 107 -60"
                fill="none"
                stroke="#6d4a30"
                strokeWidth="1.600"
                strokeLinecap="round"
              />
              <g transform="translate(65 -83)">
                <Part is="ear">
                  <path
                    d="M0 0C-12 -3 -20 10 -19 26C-18 40 -8 44 -2 37C5 28 6 9 0 0Z"
                    fill="#87492a"
                  />
                </Part>
              </g>
              <circle cx="80" cy="-73" r="3.500" fill="#33201c" />
              <circle cx="81.200" cy="-74.200" r="1.200" fill="#ffffff" />
            </g>
          </Part>
        </Part>
      </g>
    </>
  );
}

const stride = (first: number): readonly Key[] => [
  [0, { r: first }],
  [170, { r: -first }],
  [340, { r: first }],
];
const last: Key = [1790, { r: 0 }];

export const walkAroundMarketsActs: Acts = {
  stalls: {
    0: { x: -47 },
    1: [
      [60, {}],
      [1760, { x: -155 }, "linear"],
    ],
    2: [[1860, { x: -263 }, "linear"]],
  },
  dog: {
    1: again(
      10,
      170,
      [
        [85, { y: -1.6 }],
        [170, { y: 0 }],
      ],
      60,
    ),
    2: again(
      10,
      170,
      [
        [85, { y: -1.2 }],
        [170, { y: 0 }],
      ],
      60,
    ),
  },
  rear: {
    0: { x: 30 },
    1: [
      [60, {}],
      [1790, { x: 30 }],
    ],
    2: [
      [240, { x: 33 }],
      [520, { x: 8 }, "over"],
      [980, {}],
      [1060, { x: 11 }],
      [1300, { x: 0 }, "over"],
    ],
  },
  middle: {
    0: { sx: 0.52 },
    1: [
      [60, {}],
      [1790, { sx: 0.52 }],
    ],
    2: [
      [240, { sx: 0.47, sy: 1.03 }],
      [520, { sx: 0.88, sy: 1 }, "over"],
      [980, {}],
      [1060, { sx: 0.83 }],
      [1300, { sx: 1 }, "over"],
    ],
  },
  shadow: {
    0: { sx: 0.72 },
    1: [
      [60, {}],
      [1790, { sx: 0.72 }],
    ],
    2: [
      [240, {}],
      [520, { sx: 0.92 }, "over"],
      [980, {}],
      [1300, { sx: 1 }, "over"],
    ],
  },
  "leg-1": {
    1: [...again(5, 340, stride(24), 60), last],
    2: [...again(5, 340, stride(24), 60), last],
  },
  "leg-2": {
    1: [...again(5, 340, stride(-24), 60), last],
    2: [...again(5, 340, stride(-24), 60), last],
  },
  "leg-3": {
    1: [...again(5, 340, stride(-24), 60), last],
    2: [...again(5, 340, stride(-24), 60), last],
  },
  "leg-4": {
    1: [...again(5, 340, stride(24), 60), last],
    2: [...again(5, 340, stride(24), 60), last],
  },
  tail: {
    1: again(4, 420, [
      [210, { r: 26 }],
      [420, { r: -8 }],
    ]),
    2: again(6, 300, [
      [150, { r: 26 }],
      [300, { r: -8 }],
    ]),
  },
  head: {
    1: [
      [300, { r: -5 }],
      [640, { r: 3 }],
      [980, { r: -6 }],
      [1400, { r: 3 }],
      [1760, { r: 0 }],
    ],
    2: [
      [400, { r: -8 }],
      [800, { r: 4 }],
      [1200, { r: -8 }],
      [1600, { r: 5 }],
      [1860, { r: 0 }],
    ],
  },
  ear: {
    1: again(5, 340, [
      [170, { r: 9 }],
      [340, { r: -3 }],
    ]),
    2: again(5, 340, [
      [170, { r: 9 }],
      [340, { r: -3 }],
    ]),
  },
  bananas: bought(1140, 1),
  melon: bought(180, 1),
  pineapple: bought(660, 1),
  basket: bought(420, 2),
  flowers: bought(1180, 2),
};

function RabbitSeller() {
  return (
    <>
      <path d="M-11 -10C-15 -22 -14 -34 -9 -34S-3 -20 -4 -10Z" fill="#f4efec" />
      <path d="M4 -10C3 -22 5 -34 9 -34S14 -20 10 -10Z" fill="#f4efec" />
      <RabbitHead />
    </>
  );
}

interface StallProps {
  x: number;
  cloth: string;
  goods: string;
  more: string;
  seller: ReactNode;
}

function Stall({ x, cloth, goods, more, seller }: StallProps) {
  return (
    <g transform={`translate(${x} -14)`}>
      <path d="M4 -60H80V0H4Z" fill="#f3d4b4" />
      <path d="M6 0V-60M78 0V-60" stroke="#8a5a3a" strokeWidth="3" />
      <path d="M31 -20C31 -34 53 -34 53 -20Z" fill="#6fa58d" />
      <g transform="translate(41 -41) scale(.62)">{seller}</g>
      <g fill={goods}>
        <circle cx="13" cy="-28" r="4.600" />
        <circle cx="22" cy="-28" r="4.600" />
        <circle cx="17.500" cy="-34" r="4.600" />
      </g>
      <g fill={more}>
        <circle cx="62" cy="-28" r="4.600" />
        <circle cx="71" cy="-28" r="4.600" />
        <circle cx="66.500" cy="-34" r="4.600" />
      </g>
      <path d="M2 -26H82V0H2Z" fill="#c98d5c" />
      <path d="M2 -26H82V-22H2Z" fill="#dba577" />
      <path d="M22 -22V0M42 -22V0M62 -22V0" stroke="#b57a4a" strokeWidth="1.400" />
      <path
        d="M6 -72H78L84 -58Q78 -51 70.600 -58Q64 -51 57.200 -58Q50 -51 43.800 -58Q37 -51 30.400 -58Q24 -51 17 -58Q8 -51 0 -58Z"
        fill={cloth}
      />
      <path
        d="M18 -72H30L30.400 -58Q24 -51 17 -58ZM42 -72H54L57.200 -58Q50 -51 43.800 -58ZM66 -72H78L84 -58Q78 -51 70.600 -58Z"
        fill="#ffffff"
      />
    </g>
  );
}

interface LegProps {
  isFar?: boolean;
}

function Leg({ isFar = false }: LegProps) {
  return (
    <>
      <path
        d="M-6 -4C-6 -10 6 -10 6 -3L4.500 10H7C10 10 10 14.500 7 14.500H-3C-5 14.500 -5 13 -5 11Z"
        fill={isFar ? "#a15e31" : "#c17742"}
      />
      {!isFar && (
        <path
          d="M-4.800 11H9C9.600 13 8.800 14.500 7 14.500H-3C-5 14.500 -5 13 -4.800 11Z"
          fill="#efc48c"
        />
      )}
    </>
  );
}

interface ItemProps {
  name: string;
  x: number;
  children: ReactNode;
}

function Item({ name, x, children }: ItemProps) {
  return (
    <Part is={name} at={[x, -36]}>
      {children}
    </Part>
  );
}

function bought(at: number, step: 1 | 2): Act {
  const hop: readonly Key[] = [
    [at, {}],
    [at + 1, { o: 1 }],
    [at + 170, { x: 8, y: -16, r: 14, sx: 0.95, sy: 0.95 }, "out"],
    [at + 380, { x: 0, y: 0, r: 0, sx: 1, sy: 1 }, "in"],
    [at + 450, { sy: 0.86, sx: 1.08 }],
    [at + 560, { sy: 1, sx: 1 }],
  ];
  const away = { 0: { o: 0, x: 22, y: 4, sx: 0.8, sy: 0.8 } };
  return step === 1
    ? {
        ...away,
        1: hop,
        2: [
          [900, { r: 0 }],
          [1300, { r: -4 }],
          [1700, { r: 3 }],
          [1900, { r: 0 }],
        ],
      }
    : { ...away, 1: [], 2: hop };
}
