import type { Acts } from "./acting.ts";
import { Body, bodyActs, type Stance } from "./body.tsx";
import { HandWrap } from "./hand-wrap.tsx";
import { CatHead } from "./heads.tsx";
import { Part } from "./part.tsx";

/** The cat hits the bag with its elbow, its knee and its shin. Then it kicks harder, the bag comes back, and the cat hugs it and swings along. */
export function DoMuayThai() {
  return (
    <>
      <path d="M-70 -90H236V0H-70Z" fill="#cdeaf4" />
      <path d="M-70 -34Q6 -50 34 -38T92 -40T150 -38T200 -42H236V-10H-70Z" fill="#a5d6a3" />
      <g fill="none" stroke="#a5714a" strokeWidth="4" strokeLinecap="round">
        <path d="M20 -14Q24 -34 17 -54" />
        <path d="M84 -14Q81 -30 86 -46" />
      </g>
      <g fill="#5aa35c">
        <path d="M17 -53Q2 -62 -6 -46Q5 -51 17 -53Q6 -70 -8 -66Q6 -63 17 -53Q18 -72 34 -68Q23 -64 17 -53Q32 -62 39 -46Q28 -52 17 -53Z" />
        <path d="M86 -45Q75 -52 68 -40Q77 -44 86 -45Q79 -58 68 -56Q78 -52 86 -45Q88 -59 100 -56Q92 -52 86 -45Q97 -51 102 -39Q94 -44 86 -45Z" />
      </g>
      <path d="M-70 -14H236V0H-70Z" fill="#e2b07a" />
      <path d="M-70 -14H236V-11.500H-70Z" fill="#cf9860" />
      <path d="M156 -86V-12" stroke="#8a5a3a" strokeWidth="6" />
      <path
        d="M-70 -90H236V-80L176 -76L166 -80L156 -76L146 -80L136 -76L126 -80L116 -76L106 -80L96 -76L86 -80L76 -76L66 -80L56 -76L46 -80L36 -76L26 -80L16 -76L6 -80L-4 -76L-14 -80L-20 -78Z"
        fill="#c9924f"
      />
      <Part is="bag-shadow" at={[128, -4]}>
        <ellipse rx="15" ry="2.200" className="moving-shadow" />
      </Part>
      <Part is="bag" at={[128, -88]}>
        <path d="M0 0V14M0 14L-9 22M0 14L9 22" fill="none" stroke="#7c879b" strokeWidth="2.200" />
        <rect x="-14" y="20" width="28" height="58" rx="8" fill="#3f5f8f" />
        <path d="M-14 32H14M-14 66H14" stroke="#f4c23c" strokeWidth="3.200" />
        <rect x="-9.500" y="25" width="4" height="48" rx="2" fill="#7f9fcc" opacity=".7" />
        <Part is="hit" at={[-14, 48]}>
          <path
            d="M-3 -9L-7 -16M-3 9L-7 16M3 -11L5 -18M3 11L5 18"
            stroke="#ffffff"
            strokeWidth="3.200"
            strokeLinecap="round"
          />
        </Part>
        <Part is="rider">
          <g transform="translate(-24 87) scale(.92)">
            <Body
              name="hug"
              coat="#f0b368"
              shade="#d9924a"
              belly="#fdf0d8"
              bands="#d9543f"
              shorts={["#2f8f7c", "#f4c23c"]}
              hand="none"
              head={<CatHead />}
              nearHand={<HandWrap />}
              farHand={<HandWrap />}
              tail={<Tail />}
            />
          </g>
        </Part>
      </Part>
      <Part is="cat-shadow" at={[0, -4]}>
        <ellipse rx="18" ry="2.600" className="moving-shadow" />
      </Part>
      <Part is="cat">
        {" "}
        <g transform="translate(0 -4) scale(.92)">
          <Body
            name="cat"
            coat="#f0b368"
            bands="#d9543f"
            shade="#d9924a"
            belly="#fdf0d8"
            shorts={["#2f8f7c", "#f4c23c"]}
            hand="none"
            head={<CatHead isStern />}
            nearHand={<HandWrap />}
            farHand={<HandWrap />}
            tail={<Tail />}
          />
        </g>
      </Part>
    </>
  );
}

const guard: Stance = {
  up: 0,
  lean: 5,
  head: -2,
  tail: 0,
  nearArm: [-26, -112],
  farArm: [-54, -88],
  nearLeg: [22, 6],
  farLeg: [-24, 20],
};
const kick: Stance = {
  up: 0,
  lean: -38,
  head: 26,
  tail: 20,
  nearArm: [82, -24],
  farArm: [-34, -112],
  nearLeg: [-110, 0],
  farLeg: [12, -4],
  nearFoot: 74,
  farFoot: 0,
};

const hug: Stance = {
  up: 8,
  lean: 6,
  head: 0,
  tail: 0,
  nearArm: [-92, -10],
  farArm: [-104, -6],
  nearLeg: [-64, 70],
  farLeg: [-78, 78],
};

export const doMuayThaiActs: Acts = {
  ...bodyActs(
    "cat",
    { ...guard, x: 66 },
    [
      [100, { x: 64, nearLeg: [30, 14] }],
      [
        220,
        {
          x: 92,
          lean: 0,
          nearArm: [-70, -140],
          farArm: [-34, -122],
          nearLeg: [30, 0],
          farLeg: [-20, 16],
        },
      ],
      [
        310,
        {
          x: 111,
          lean: 4,
          head: -4,
          nearArm: [-106, -150],
          farArm: [-34, -122],
          nearLeg: [34, -2],
          farLeg: [-16, 12],
        },
        "in",
      ],
      [400, {}],
      [560, { x: 88, lean: -4, nearLeg: [-50, 94], farLeg: [6, 4], nearFoot: 20 }],
      [
        680,
        {
          x: 106,
          lean: -24,
          head: 16,
          nearLeg: [-112, 146],
          farLeg: [12, -4],
          nearArm: [-8, -126],
          farArm: [-38, -112],
          nearFoot: 26,
          tail: 14,
        },
        "in",
      ],
      [780, { x: 106, nearFoot: 26 }],
      [960, { ...guard, x: 74 }],
      [1040, { x: 72, lean: 10 }],
      [
        1160,
        {
          x: 84,
          lean: -16,
          head: 10,
          nearLeg: [-76, 98],
          farLeg: [6, 2],
          nearArm: [20, -70],
          nearFoot: 50,
        },
      ],
      [1270, { x: 94, ...kick }, "in"],
      [1760, { x: 94, ...kick, lean: -36 }],
    ],
    [
      [200, { ...guard, x: 74 }],
      [380, { x: 68, lean: 14, nearLeg: [34, 22], farLeg: [-32, 40] }],
      [
        560,
        {
          x: 84,
          lean: -14,
          head: 10,
          nearLeg: [-76, 98],
          farLeg: [6, 2],
          nearArm: [20, -70],
          nearFoot: 50,
        },
      ],
      [660, { x: 95, ...kick }, "in"],
      [820, { x: 95, ...kick }],
      [1010, { ...guard, x: 84, lean: -4, nearArm: [-90, -30], farArm: [-96, -20] }],
      [1240, { x: 92, lean: 4 }],
      [1640, { ...guard, x: 78 }],
      [1780, { x: 72, lean: 10 }],
      [
        1880,
        {
          x: 84,
          lean: -16,
          head: 10,
          nearLeg: [-76, 98],
          farLeg: [6, 2],
          nearArm: [20, -70],
          nearFoot: 50,
        },
      ],
      [1980, { x: 94, ...kick }, "in"],
      [2250, { x: 94, ...kick, lean: -36 }],
    ],
  ),
  cat: {
    2: [
      [1240, {}],
      [1241, { o: 0 }],
      [1680, {}],
      [1681, { o: 1 }],
    ],
  },
  rider: {
    0: { o: 0 },
    2: [
      [1240, {}],
      [1241, { o: 1 }],
      [1680, {}],
      [1681, { o: 0 }],
    ],
  },
  ...bodyActs(
    "hug",
    hug,
    [],
    [
      [1240, {}],
      [1420, { farLeg: [-60, 60], nearLeg: [-74, 84], head: 4 }],
      [1700, { tail: 34, head: -6 }],
      [2000, { tail: 0, head: 2 }],
      [2250, { tail: 26, head: -4 }],
    ],
  ),
  "cat-shadow": {
    0: { x: 61 },
    1: [
      [310, { x: 96 }],
      [560, { x: 80 }],
      [680, { x: 90 }],
      [960, { x: 67 }],
      [1270, { x: 84 }],
    ],
    2: [
      [380, { x: 63 }],
      [660, { x: 87 }],
      [1010, { x: 77 }],
      [1240, { x: 85 }],
      [1300, { o: 0 }],
      [1660, { x: 67 }],
      [1720, { o: 1 }],
      [1980, { x: 84 }],
    ],
  },
  bag: {
    1: [
      [300, {}],
      [390, { r: -5 }, "out"],
      [540, { r: 2 }],
      [660, { r: 0 }],
      [760, { r: -7 }, "out"],
      [960, { r: 4 }],
      [1120, { r: -2 }],
      [1250, { r: 0 }],
      [1360, { r: -11 }, "out"],
      [1760, { r: -8 }],
    ],
    2: [
      [200, { r: 0 }],
      [640, {}],
      [980, { r: -34 }, "out"],
      [1240, { r: -4 }, "in"],
      [1440, { r: 13 }, "out"],
      [1680, { r: 0 }],
      [1970, {}],
      [2080, { r: -11 }, "out"],
      [2250, { r: -8 }],
    ],
  },
  "bag-shadow": {
    1: [
      [300, {}],
      [390, { x: 6 }, "out"],
      [540, { x: -2 }],
      [660, { x: 0 }],
      [760, { x: 8 }, "out"],
      [960, { x: -5 }],
      [1250, { x: 0 }],
      [1360, { x: 13 }, "out"],
      [1760, { x: 10 }],
    ],
    2: [
      [200, { x: 0 }],
      [640, {}],
      [980, { x: 42 }, "out"],
      [1240, { x: 4 }, "in"],
      [1440, { x: -18 }, "out"],
      [1680, { x: 0 }],
      [1970, {}],
      [2080, { x: 13 }, "out"],
      [2250, { x: 10 }],
    ],
  },
  hit: {
    0: { o: 0, sx: 0.4, sy: 0.4, y: -14 },
    1: [
      [300, {}],
      [340, { o: 1, sx: 1, sy: 1 }, "out"],
      [440, { o: 0 }],
      [659, { sx: 0.4, sy: 0.4, y: 0 }],
      [700, { o: 1, sx: 1, sy: 1 }, "out"],
      [800, {}],
      [880, { o: 0 }],
      [1249, { sx: 0.4, sy: 0.4, y: -6 }],
      [1290, { o: 1, sx: 1.1, sy: 1.1 }, "out"],
    ],
    2: [
      [150, { o: 0 }],
      [640, { sx: 0.4, sy: 0.4 }],
      [680, { o: 1, sx: 1.3, sy: 1.3 }, "out"],
      [820, {}],
      [900, { o: 0 }],
      [1959, { sx: 0.4, sy: 0.4 }],
      [2000, { o: 1, sx: 1.1, sy: 1.1 }, "out"],
    ],
  },
};

function Tail() {
  return (
    <path
      d="M0 0C-12 5 -19 0 -19 -11"
      fill="none"
      stroke="#d9924a"
      strokeWidth="5"
      strokeLinecap="round"
    />
  );
}
