import { again, type Acts } from "../hobbies/acting.ts";
import { DogHead } from "../hobbies/heads.tsx";
import { Part } from "../hobbies/part.tsx";
import { Bowl } from "./bowl.tsx";
import { Spark } from "../spark.tsx";
import { pops } from "./pops.ts";

/** A dog tastes its noodles, shuts its eyes and licks its face. Then it licks the bowl until it shines. */
export function Delicious() {
  return (
    <>
      <ellipse cx="83" cy="-1.500" rx="66" ry="3" className="moving-shadow" />
      <path d="M34 -24C32 -42 42 -48 56 -48S80 -42 78 -24Z" fill="#e8dccb" />
      <path d="M44 -24C44 -36 49 -41 56 -41S68 -36 68 -24Z" fill="#fbf4ea" />
      <Part is="head" at={[56, -44]}>
        <path
          d="M-15 4Q-2 12 12 5"
          fill="none"
          stroke="#d9543f"
          strokeWidth="5.500"
          strokeLinecap="round"
        />
        <g transform="translate(-4 -12) scale(1.28)">
          <DogHead />
          <Part is="shut" at={[8.5, -3]}>
            <ellipse cx="-6" rx="4.600" ry="4.400" fill="#8a6248" />
            <ellipse cx="6" rx="4.600" ry="4.400" fill="#8a6248" />
            <path
              d="M-9.500 1Q-6 -4 -2.500 1M2.500 1Q6 -4 9.500 1"
              fill="none"
              stroke="#33201c"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Part>
          <Part is="tongue" at={[12, 8.5]}>
            <path d="M-4.500 -1H4.500V5Q4.500 10 0 10T-4.500 5Z" fill="#ef7f86" />
            <path d="M0 0V6" stroke="#d2606a" strokeWidth="1.300" strokeLinecap="round" />
          </Part>
        </g>
      </Part>
      <path d="M12 -24H154V-18H12Z" fill="#c98a52" />
      <path d="M12 -18H154V-15.500H12Z" fill="#a86d3b" />
      <path
        d="M22 -15.500V-2M144 -15.500V-2"
        stroke="#a86d3b"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <Part is="bowl" at={[112, -24]}>
        <Part is="noodles" at={[0, -17]}>
          <path
            d="M-22 2C-22 -6 -14 -9 -8 -8C-4 -12 6 -12 10 -8C18 -9 22 -4 22 2Z"
            fill="#f7dfa3"
          />
          <path
            d="M-18 0Q-12 -8 -6 0M-8 0Q0 -11 8 0M4 0Q12 -8 18 0"
            fill="none"
            stroke="#e0b85f"
            strokeWidth="1.800"
          />
          <circle cx="-9" cy="-6" r="4" fill="#fdf6e6" />
          <circle cx="-9" cy="-6" r="1.900" fill="#f08a3c" />
          <path
            d="M6 -9L14 -7M4 -7L11 -4"
            stroke="#6ea63c"
            strokeWidth="2.400"
            strokeLinecap="round"
          />
        </Part>
        <g transform="scale(1.620 1.880)">
          <Bowl />
        </g>
      </Part>
      <path
        d="M139 -25.500H153M140 -28L153 -27"
        stroke="#b94632"
        strokeWidth="1.800"
        strokeLinecap="round"
      />
      <Part is="steam" at={[112, -52]}>
        <path
          d="M-9 4Q-13 0 -9 -5T-9 -14M1 2Q-3 -3 1 -8T1 -17M11 4Q7 0 11 -5T11 -14"
          fill="none"
          stroke="#a9b7cb"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
      </Part>
      <Part is="spark-1" at={[88, -74]}>
        <Spark x={0} y={0} size={8} />
      </Part>
      <Part is="spark-2" at={[20, -66]}>
        <Spark x={0} y={0} size={6} />
      </Part>
      <Part is="spark-3" at={[28, -79]}>
        <Spark x={0} y={0} size={4} />
      </Part>
      <Part is="shine" at={[128, -46]}>
        <Spark x={0} y={0} size={10} />
      </Part>
    </>
  );
}

export const deliciousActs: Acts = {
  head: {
    1: [
      [260, { r: 26, x: 12, y: 4 }],
      [460, { r: 26, x: 12, y: 4 }],
      [760, { r: -6, x: 0, y: 0 }],
      [1060, { r: 4 }],
      [1360, { r: -4 }],
      [1660, { r: 0 }],
    ],
    2: [
      [300, { r: 30, x: 16, y: 6 }],
      ...again(
        3,
        260,
        [
          [130, { r: 24, y: 3 }],
          [260, { r: 32, y: 7 }],
        ],
        300,
      ),
      [1400, { r: -4, x: 0, y: 0 }],
    ],
  },
  shut: {
    0: { o: 0 },
    1: [
      [620, {}],
      [621, { o: 1 }],
    ],
  },
  tongue: {
    0: { o: 0, sy: 0.3 },
    1: [
      [760, {}],
      [761, { o: 1 }],
      [900, { sy: 1, r: 50 }],
      [1060, { r: -50 }],
      [1220, { r: 50 }],
      [1380, { r: -40 }],
      [1560, { r: 0 }],
    ],
  },
  noodles: {
    2: [
      [300, {}],
      [1040, { y: 12, sy: 0.3 }],
      [1060, { o: 0 }],
    ],
  },
  bowl: {
    2: again(
      3,
      260,
      [
        [130, { r: -5 }],
        [260, { r: 4 }],
      ],
      300,
    ).concat([[1260, { r: 0 }]]),
  },
  steam: {
    1: [
      [400, { y: -2, sy: 1.1 }],
      [800, { y: 0, sy: 0.94 }],
      [1200, { y: -2, sy: 1.1 }],
      [1600, { y: 0, sy: 1 }],
    ],
    2: [[240, { o: 0 }]],
  },
  "spark-1": pops(820, 160),
  "spark-2": pops(960, 160),
  "spark-3": pops(1100, 160),
  shine: {
    0: { o: 0, sx: 0.2, sy: 0.2 },
    2: [
      [1260, {}],
      [1261, { o: 1 }],
      [1520, { sx: 1, sy: 1, r: 90 }, "over"],
    ],
  },
};
