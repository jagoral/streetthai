import type { Acts } from "../hobbies/acting.ts";
import { Body, bodyActs } from "../hobbies/body.tsx";
import { CatHead, MouseHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";
import { GladEyes } from "./glad-eyes.tsx";

/** A mouse brings a present to a cat, and the cat is glad. Then the cat opens it, and there is a present inside. */
export function Gift() {
  return (
    <>
      <Part is="mouse-shadow" at={[36, -1.5]}>
        <ellipse rx="14" ry="2.600" className="moving-shadow" />
      </Part>
      <ellipse cx="136" cy="-1.500" rx="23" ry="2.800" className="moving-shadow" />
      <Part is="gift-shadow" at={[86, -1.5]}>
        <ellipse rx="22" ry="2.600" className="moving-shadow" />
      </Part>
      <g transform="translate(138 -2) scale(-1 1)">
        <path
          d="M-14 -4C-26 -2 -27 -12 -22 -18"
          fill="none"
          stroke="#d9924a"
          strokeWidth="5.500"
          strokeLinecap="round"
        />
        <path d="M-16 0C-19 -20 -11 -33 0 -33S18 -20 16 0Z" fill="#f0b368" />
        <path
          d="M-14 -13H-8M-14.500 -7H-9"
          stroke="#d9924a"
          strokeWidth="2.400"
          strokeLinecap="round"
        />
      </g>
      <Part is="cat-head" at={[136, -31]}>
        <g transform="translate(-2 -12) scale(-.98 .98)">
          <CatHead />
          <Part is="glad" at={[8.8, -1.5]}>
            <GladEyes lid="#f0b368" />
          </Part>
        </g>
      </Part>
      <Part is="tiny" at={[86, -2]}>
        <g transform="scale(.17)">
          <Parcel paper="#ffdc70" ribbon="#d9543f" />
          <Lid paper="#ffdc70" ribbon="#d9543f" />
        </g>
      </Part>
      <Part is="small" at={[86, -2]}>
        <g transform="scale(.4)">
          <Parcel paper="#8c6bb1" ribbon="#ffdc70" />
        </g>
        <Part is="small-lid" at={[0, -14.4]}>
          <g transform="translate(0 14.400) scale(.4)">
            <Lid paper="#8c6bb1" ribbon="#ffdc70" />
          </g>
        </Part>
      </Part>
      <Part is="gift" at={[86, -2]}>
        <g transform="scale(.8)">
          <Parcel paper="#d9543f" ribbon="#ffdc70" />
        </g>
        <Part is="lid" at={[0, -29]}>
          <g transform="translate(0 29) scale(.8)">
            <Lid paper="#d9543f" ribbon="#ffdc70" />
          </g>
        </Part>
      </Part>
      <g transform="translate(36 -2) scale(.64)">
        <Body
          name="mouse"
          coat="#b5b8c8"
          shade="#9a9db0"
          belly="#e8e9f0"
          head={<MouseHead />}
          tail={
            <path
              d="M0 2C-10 6 -18 2 -20 -6"
              fill="none"
              stroke="#d9a5a8"
              strokeWidth="2.800"
              strokeLinecap="round"
            />
          }
        />
      </g>
      <Part is="paw" at={[126, -23]}>
        <path d="M0 0L-16 -3" stroke="#e5a253" strokeWidth="7" strokeLinecap="round" />
        <circle cx="-17" cy="-3" r="4.200" fill="#fdf0d8" />
      </Part>
    </>
  );
}

const hold = { nearArm: [-62, -26], farArm: [-70, -18], lean: -10, head: 6 } as const;
const steps = [
  { nearLeg: [-22, 20], farLeg: [20, 14] },
  { nearLeg: [20, 14], farLeg: [-22, 20] },
] as const;

export const giftActs: Acts = {
  ...bodyActs(
    "mouse",
    { x: -24, ...hold },
    [
      ...[0, 1, 2, 3].map(
        (turn) =>
          [
            120 + turn * 150,
            {
              x: -18 + turn * 8,
              lean: turn % 2 === 0 ? -12 : -7,
              ...(turn % 2 === 0 ? steps[0] : steps[1]),
            },
            "linear",
          ] as const,
      ),
      [
        760,
        {
          x: 10,
          nearLeg: [-14, 30],
          farLeg: [2, 28],
          lean: 18,
          nearArm: [-66, -4],
          farArm: [-72, -2],
        },
      ],
      [1080, { nearLeg: [3, 0], farLeg: [-4, 2], lean: 4, head: -4 }],
    ],
    [
      [400, { nearArm: [-20, -12], farArm: [-26, -10], lean: 0 }],
      [1100, { head: -12 }],
    ],
  ),
  "mouse-shadow": {
    0: { x: -15 },
    1: [[760, { x: 6 }, "linear"]],
  },
  gift: {
    0: { x: -27, y: -9, r: -4 },
    1: [
      [120, {}],
      [270, { x: -22, r: 3, y: -11 }],
      [420, { x: -17, r: -4, y: -9 }],
      [580, { x: -9, r: 0, y: -10 }],
      [760, { x: 0, y: 0 }, "in"],
      [840, { sx: 1.05, sy: 0.93 }],
      [980, { sx: 1, sy: 1 }, "over"],
    ],
  },
  "gift-shadow": {
    0: { x: -27, sx: 0.8 },
    1: [[760, { x: 0, sx: 1 }]],
  },
  "cat-head": {
    1: [
      [760, {}],
      [940, { r: -8, y: -2 }],
      [1160, { r: 4, y: 0 }],
      [1380, { r: -4 }],
    ],
    2: [
      [300, { r: 0 }],
      [900, { r: -10 }],
      [1300, { r: 0 }],
    ],
  },
  glad: {
    0: { o: 0 },
    1: [
      [780, {}],
      [781, { o: 1 }],
    ],
    2: [
      [160, { o: 0 }],
      [1380, {}],
      [1381, { o: 1 }],
    ],
  },
  paw: {
    0: { r: -20, x: 8 },
    1: [
      [600, {}],
      [820, { r: 0, x: 0 }, "out"],
    ],
    2: [
      [200, { r: 24, y: -5 }],
      [420, { r: 40, y: -6 }],
      [760, { r: 0, y: 0 }],
    ],
  },
  lid: {
    2: [
      [240, {}],
      [520, { x: 30, y: -36, r: 20 }, "out"],
      [800, { x: 51, y: -33, r: 9 }, "in"],
      [900, { y: -35 }],
      [1000, { y: -33 }],
    ],
  },
  small: {
    0: { o: 0 },
    1: [
      [1079, {}],
      [1080, { o: 1 }],
    ],
    2: [
      [300, {}],
      [620, { y: -40 }, "out"],
      [800, { y: -27 }, "in"],
    ],
  },
  "small-lid": {
    2: [
      [860, {}],
      [1060, { x: -20, y: -18, r: -16 }, "out"],
      [1340, { x: -40, y: -13, r: -6 }, "in"],
    ],
  },
  tiny: {
    0: { o: 0 },
    2: [
      [920, { y: -28 }],
      [921, { o: 1 }],
      [1160, { y: -52 }, "out"],
      [1340, { y: -41 }, "in"],
    ],
  },
};

interface PaperProps {
  paper: string;
  ribbon: string;
}

function Parcel({ paper, ribbon }: PaperProps) {
  return (
    <>
      <path d="M-24 -37H24V-2Q24 0 22 0H-22Q-24 0 -24 -2Z" fill={paper} />
      <path d="M-24 -37H24V-31H-24Z" fill="#33201c" opacity=".14" />
      <path d="M-5 -37H5V0H-5Z" fill={ribbon} />
    </>
  );
}

function Lid({ paper, ribbon }: PaperProps) {
  return (
    <>
      <path
        d="M0 -47C-6 -62 -22 -62 -19 -52C-17 -46 -7 -46 0 -46C7 -46 17 -46 19 -52C22 -62 6 -62 0 -47Z"
        fill={ribbon}
      />
      <path
        d="M-4 -49C-8 -56 -15 -56 -14 -52C-13 -49 -8 -49 -4 -49ZM4 -49C8 -56 15 -56 14 -52C13 -49 8 -49 4 -49Z"
        fill="#33201c"
        opacity=".2"
      />
      <path d="M-28 -47H28V-36H-28Z" fill={paper} />
      <path d="M-5 -47H5V-36H-5Z" fill={ribbon} />
    </>
  );
}
