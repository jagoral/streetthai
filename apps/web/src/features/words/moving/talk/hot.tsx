import { again, type Act, type Acts } from "../hobbies/acting.ts";
import { BearHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";
import { Drop } from "./drop.tsx";

/** A bear sweats in the sun, and its ice lolly melts. Then the bear opens the zip of its fur. */
export function Hot() {
  return (
    <>
      <ellipse cx="62" cy="-1.500" rx="42" ry="3.200" className="moving-shadow" />
      <Part is="sun" at={[137, -58]}>
        <Part is="rays">
          <path
            d="M0 -17V-23M12 -12L16 -16M17 0H23M12 12L16 16M0 17V23M-12 12L-16 16M-17 0H-23M-12 -12L-16 -16"
            stroke="#e8883a"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </Part>
        <circle r="13.500" fill="#ffdc70" />
      </Part>
      <Part is="head" at={[62, -44]}>
        <g transform="translate(-3 -13) scale(1.04)">
          <BearHead />
          <ellipse cx="-4" cy="3" rx="3.600" ry="2.400" fill="#e2725c" />
          <Part is="lids" at={[8.7, -3]}>
            <path d="M-10.500 -4.500H-2V1H-10.500ZM2 -4.500H10.500V1H2Z" fill="#a06a48" />
            <path
              d="M-10 1Q-6 3.500 -2.500 .500M2.500 .500Q6 3.500 10 1"
              fill="none"
              stroke="#33201c"
              strokeWidth="1.800"
              strokeLinecap="round"
            />
          </Part>
          <Part is="tongue" at={[10.5, 9]}>
            <path d="M-4 -1H4V5Q4 9.500 0 9.500T-4 5Z" fill="#ef7f86" />
            <path d="M0 0V5.500" stroke="#d2606a" strokeWidth="1.200" strokeLinecap="round" />
          </Part>
        </g>
      </Part>
      <path
        d="M62 -47C80 -47 90 -36 90 -22C90 -8 80 -2 62 -2S34 -8 34 -22C34 -36 44 -47 62 -47Z"
        fill="#a06a48"
      />
      <Part is="shirt">
        <path
          d="M62 -46C74 -46 80 -36 80 -22C80 -9 74 -3 62 -3S44 -9 44 -22C44 -36 50 -46 62 -46Z"
          fill="#d9ae8a"
        />
        <path
          d="M51 -45V-38Q62 -28 73 -38V-45L77 -38Q80 -32 80 -22C80 -9 74 -3 62 -3S44 -9 44 -22Q44 -32 47 -38Z"
          fill="#ffffff"
        />
        <path
          d="M46 -24Q62 -20 78 -24M44 -16Q62 -12 80 -16M47 -8.500Q62 -5 77 -8.500"
          fill="none"
          stroke="#4f8fc0"
          strokeWidth="3.400"
        />
      </Part>
      <Part is="fur-left" at={[44, -6]}>
        <path d="M18 -41C4 -41 -4 -30 -4 -16C-4 -4 4 3 18 3Z" fill="#a06a48" />
        <path d="M18 -36C8 -34 4 -26 4 -16S8 -2 18 1Z" fill="#efd3b3" />
      </Part>
      <Part is="fur-right" at={[80, -6]}>
        <path d="M-18 -41C-4 -41 4 -30 4 -16C4 -4 -4 3 -18 3Z" fill="#a06a48" />
        <path d="M-18 -36C-8 -34 -4 -26 -4 -16S-8 -2 -18 1Z" fill="#efd3b3" />
      </Part>
      <Part is="zip" at={[62, -43]}>
        <path d="M0 0V40" stroke="#7f8ca3" strokeWidth="2.600" strokeDasharray="2 1.600" />
      </Part>
      <Part is="pull" at={[62, -42]}>
        <path d="M-3 -2H3L2 8H-2Z" fill="#c3cfe0" stroke="#7f8ca3" strokeWidth="1.200" />
      </Part>
      <ellipse cx="42" cy="-7" rx="11" ry="6.500" fill="#8d5c3e" />
      <ellipse cx="82" cy="-7" rx="11" ry="6.500" fill="#8d5c3e" />
      <Part is="near-arm" at={[40, -34]}>
        <path
          d="M0 0Q-9 10 -4 20"
          fill="none"
          stroke="#8d5c3e"
          strokeWidth="9.500"
          strokeLinecap="round"
        />
      </Part>
      <Part is="melted" at={[108, -2.5]}>
        <ellipse rx="11" ry="2.600" fill="#ef7f86" />
      </Part>
      <path
        d="M85 -34Q94 -30 104 -33"
        fill="none"
        stroke="#8d5c3e"
        strokeWidth="9.500"
        strokeLinecap="round"
      />
      <path d="M106 -26V-44" stroke="#e0b77c" strokeWidth="3.600" strokeLinecap="round" />
      <Part is="lolly" at={[106, -40]}>
        <path d="M-8 0V-18Q-8 -26 0 -26T8 -18V0Q4 4 2 0T-3 1T-8 0Z" fill="#ef7f86" />
        <path d="M-4 -7V-17" stroke="#fbc1c4" strokeWidth="2.600" strokeLinecap="round" />
      </Part>
      <Part is="drip" at={[108, -36]}>
        <path d="M0 -5C3.500 0 3 4 0 4S-3.500 0 0 -5Z" fill="#ef7f86" />
      </Part>
      <Part is="sweat-1" at={[30, -62]}>
        <Drop />
      </Part>
      <Part is="sweat-2" at={[92, -72]}>
        <Drop />
      </Part>
      <Part is="sweat-3" at={[36, -78]}>
        <Drop />
      </Part>
    </>
  );
}

export const hotActs: Acts = {
  sun: {
    1: again(2, 700, [
      [350, { sx: 1.14, sy: 1.14 }],
      [700, { sx: 1, sy: 1 }],
    ]),
  },
  rays: {
    1: [[1500, { r: 90 }, "linear"]],
    2: [[1700, { r: 180 }, "linear"]],
  },
  head: {
    1: [
      [500, { r: -6 }],
      [1000, { r: 6 }],
      [1500, { r: 3 }],
    ],
    2: [
      [300, { r: 12 }],
      [900, { r: 12 }],
      [1300, { r: -4 }],
    ],
  },
  lids: {
    0: { o: 0 },
    1: [
      [300, {}],
      [301, { o: 1 }],
    ],
  },
  tongue: {
    0: { o: 0, sy: 0.4 },
    1: [
      [400, {}],
      [401, { o: 1 }],
      [600, { sy: 1 }],
      ...again(
        3,
        300,
        [
          [150, { sy: 0.7 }],
          [300, { sy: 1 }],
        ],
        600,
      ),
    ],
  },
  lolly: {
    1: [
      [300, {}],
      [1500, { sy: 0.66, sx: 1.04 }],
    ],
    2: [[1500, { sy: 0.3, sx: 1.1 }]],
  },
  melted: {
    0: { o: 0, sx: 0.1 },
    1: [
      [760, {}],
      [761, { o: 1 }],
      [1500, { sx: 0.7 }],
    ],
    2: [[1500, { sx: 1.2 }]],
  },
  drip: {
    0: { o: 0 },
    1: again(
      2,
      480,
      [
        [1, { y: 0, o: 0 }, "hold"],
        [60, { o: 1 }],
        [420, { y: 30 }, "in"],
        [430, { o: 0 }],
      ],
      400,
    ),
  },
  "sweat-1": sweats(420, -5),
  "sweat-2": sweats(620, 5),
  "sweat-3": sweats(820, -5),
  "near-arm": {
    2: [
      [260, { r: -128 }],
      [360, { r: -128 }],
      [860, { r: -44 }, "linear"],
      [1200, { r: 14 }],
    ],
  },
  pull: {
    0: { o: 0 },
    2: [
      [260, {}],
      [300, { o: 1 }],
      [360, {}],
      [860, { y: 30 }, "linear"],
      [900, { o: 0 }],
    ],
  },
  zip: {
    0: { o: 0 },
    2: [
      [260, {}],
      [300, { o: 1 }],
      [880, {}],
      [900, { o: 0 }],
    ],
  },
  shirt: {
    0: { o: 0 },
    2: [
      [300, {}],
      [301, { o: 1 }],
    ],
  },
  "fur-left": {
    2: [
      [880, {}],
      [1160, { sx: 0.34 }, "over"],
    ],
  },
  "fur-right": {
    2: [
      [880, {}],
      [1160, { sx: 0.34 }, "over"],
    ],
  },
};

function sweats(at: number, x: number): Act {
  return {
    0: { o: 0 },
    1: [
      [at, {}],
      [at + 40, { o: 1 }],
      [at + 360, { x, y: 10 }, "in"],
      [at + 361, { o: 0 }],
      [at + 400, { x: 0, y: 0 }],
      [at + 460, { o: 1 }],
      [at + 700, { x: x / 2, y: 4 }],
    ],
    2: [[900, { x, y: 10 }]],
  };
}
