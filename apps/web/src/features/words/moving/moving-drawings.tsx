import type { ReactNode } from "react";
import type { MovingWordId } from "./moving-words.ts";

export interface MovingDrawingProps {
  id: MovingWordId;
}

/** Every drawing stands on the lower edge of its row, at the point 0, 0. One unit is one pixel. */
export function MovingDrawing({ id }: MovingDrawingProps) {
  const Drawing = drawings[id];
  return (
    <svg viewBox="0 -86 166 86" className="moving-drawing">
      <Drawing />
    </svg>
  );
}

const drawings: Readonly<Record<MovingWordId, () => ReactNode>> = {
  "word-big": BigElephant,
  "word-long-length": LongCat,
  "word-light-weight": LightElephant,
  "word-fast": FastDog,
};

function BigElephant() {
  return (
    <>
      <path
        d="M62 -30C62 1 32 1 32 -34"
        fill="none"
        stroke="#93a2b8"
        strokeWidth="21"
        strokeLinecap="round"
        className="big-trunk"
      />
      <g className="big-size">
        <g transform="translate(-13 -141)">
          <ellipse cx="86" cy="141" rx="66" ry="4" className="moving-shadow" />
          <Elephant />
        </g>
      </g>
    </>
  );
}

function LightElephant() {
  return (
    <>
      <ellipse cx="60" cy="-5" rx="24" ry="3" className="moving-shadow" />
      <ellipse cx="118" cy="-5" rx="32" ry="3" className="moving-shadow light-shadow" />
      <g transform="translate(58 -15) scale(.5)">
        <g className="light-wing">
          <path
            d="M0 -8C20 -13 48 -11 68 -5C73 -3 71 4 64 5C66 11 58 13 52 10C50 15 40 14 36 11C24 13 8 11 0 8C-6 5 -6 -5 0 -8Z"
            fill="#d1b322"
          />
        </g>
      </g>
      <Duck />
      <g className="light-elephant">
        <g transform="scale(.44) translate(-83 -141)">
          <Elephant />
        </g>
      </g>
    </>
  );
}

function Duck() {
  return (
    <g transform="translate(58 -19) scale(.5)">
      <path
        d="M-34 4C-20 10 -6 2 0 -8C-8 -18 -4 -36 12 -36C27 -36 34 -24 30 -13C28 -6 32 0 32 8C32 22 18 28 2 28C-18 28 -32 20 -34 4Z"
        fill="#ffd83d"
      />
      <path
        d="M30 -13C28 -6 32 0 32 8C32 22 18 28 2 28C-18 28 -32 20 -34 4C-26 22 18 22 22 2C22 -6 26 -10 30 -13Z"
        fill="#e0c42c"
      />
      <path d="M29 -26L45 -21C45 -17 38 -15 30 -16Z" fill="#e0944a" />
      <path d="M-18 6C-8 4 4 4 12 8C8 18 -10 20 -18 6Z" fill="#c9ab1e" />
      <g className="light-look">
        <circle cx="17" cy="-24" r="4" fill="#33201c" />
        <circle cx="18.5" cy="-25.5" r="1.3" fill="#ffffff" />
      </g>
    </g>
  );
}

function LongCat() {
  return (
    <g transform="translate(24 -5) scale(.6)">
      <ellipse cx="22" cy="0" rx="26" ry="5" className="moving-shadow" />
      <g className="long-front">
        <ellipse cx="38" cy="0" rx="26" ry="5" className="moving-shadow" />
      </g>
      <path
        d="M4 -54C-18 -50 -22 -70 -12 -84"
        fill="none"
        stroke="#d2914a"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <Leg x={13} coat="#d2914a" />
      <g className="long-front">
        <Leg x={39} coat="#d2914a" className="long-leg" />
      </g>
      <path d="M24 -63H12C-10 -63 -10 -25 12 -25H24Z" fill="#f0b368" />
      <path d="M24 -33H-3C1 -27 6 -25 12 -25H24Z" fill="#d2914a" />
      <svg x="20" y="-70" width="800" height="50" viewBox="20 -70 800 50">
        <g className="long-front">
          <path d="M-400 -63H32C54 -63 54 -25 32 -25H-400Z" fill="#f0b368" />
          <path d="M-400 -33H47C43 -27 38 -25 32 -25H-400Z" fill="#d2914a" />
          <path d={stripes} fill="none" stroke="#d2914a" strokeWidth="5" strokeLinecap="round" />
        </g>
      </svg>
      <Leg x={4} coat="#f0b368" paw="#fdf0d8" />
      <g className="long-front">
        <Leg x={28} coat="#f0b368" paw="#fdf0d8" className="long-leg long-leg-near" />
        <g transform="translate(47 -70)">
          <g className="moving-look">
            <CatHead />
          </g>
        </g>
      </g>
      <g className="long-back">
        <path d="M400 -114H214V-78H400Z" fill="#f0b368" />
        <path d="M400 -86H214V-78H400Z" fill="#d2914a" />
        <g transform="translate(202 -93)">
          <g className="moving-look">
            <CatHead />
          </g>
        </g>
      </g>
    </g>
  );
}

const stripes = Array.from(
  { length: 28 },
  (_, index) => `M${18 - index * 14} -67q3 11 1 ${17 + (index % 2) * 5}`,
).join("");

function FastDog() {
  return (
    <g transform="translate(50 -5) scale(.62)">
      <g className="fast-shadow">
        <ellipse cx="26" cy="0" rx="40" ry="5" className="moving-shadow" />
      </g>
      <path
        d="M-62 -62H-28M-70 -42H-24M-58 -22H-22"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        className="fast-lines"
      />
      <g className="fast-run">
        <g className="fast-lean">
          <path
            d="M3 -52C-12 -56 -20 -66 -17 -80"
            fill="none"
            stroke="#b9783c"
            strokeWidth="8"
            strokeLinecap="round"
            className="fast-tail"
          />
          <Leg x={13} coat="#b9783c" className="fast-leg" />
          <Leg x={45} coat="#b9783c" className="fast-leg fast-leg-front" />
          <path d="M12 -61H38C60 -61 60 -25 38 -25H12C-10 -25 -10 -61 12 -61Z" fill="#e0a15e" />
          <path d="M-3 -33H53C49 -27 44 -25 38 -25H12C6 -25 1 -27 -3 -33Z" fill="#b9783c" />
          <Leg x={4} coat="#e0a15e" paw="#f6e3c4" className="fast-leg" />
          <Leg x={34} coat="#e0a15e" paw="#f6e3c4" className="fast-leg fast-leg-front" />
          <g transform="translate(54 -72)">
            <g className="moving-look">
              <DogHead />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

interface LegProps {
  x: number;
  coat: string;
  paw?: string;
  className?: string;
}

function Leg({ x, coat, paw, className }: LegProps) {
  return (
    <g transform={`translate(${x} -36)`}>
      <g className={className}>
        <path d="M-6 0H6V31C6 34.5 3.5 36 0 36S-6 34.5 -6 31Z" fill={coat} />
        {paw !== undefined && <path d="M-6 29H6V31C6 34.5 3.5 36 0 36S-6 34.5 -6 31Z" fill={paw} />}
      </g>
    </g>
  );
}

function CatHead() {
  return (
    <>
      <CatEar />
      <g transform="scale(-1 1)">
        <CatEar />
      </g>
      <path
        d="M-30 2C-30 -13 -17 -20 0 -20S30 -13 30 2C30 17 15 26 0 26S-30 17 -30 2Z"
        fill="#f0b368"
      />
      <path
        d="M17 -16.5C25.5 -13 30 -7 30 2C30 17 15 26 0 26C16 23 25 13 24.5 1C24 -7 21 -13 17 -16.5Z"
        fill="#d2914a"
      />
      <path
        d="M-2.8 -20.2H2.8L1.4 -10.5C1 -9.5 -1 -9.5 -1.4 -10.5ZM-10 -18.8L-5.5 -19.8L-6 -12.5C-6.4 -11.5 -7.6 -11.5 -8 -12.5ZM10 -18.8L5.5 -19.8L6 -12.5C6.4 -11.5 7.6 -11.5 8 -12.5Z"
        fill="#d2914a"
      />
      <ellipse cx="-6" cy="13.5" rx="8.8" ry="7" fill="#fdf0d8" />
      <ellipse cx="6" cy="13.5" rx="8.8" ry="7" fill="#fdf0d8" />
      <path d="M-4 8.5H4C5 10.5 2 13 0 13S-5 10.5 -4 8.5Z" fill="#d9705c" />
      <path
        d="M0 13V15M-5.5 15C-4.5 18 -1 18 0 15C1 18 4.5 18 5.5 15"
        fill="none"
        stroke="#6d5139"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <g className="long-eyes">
        {[-13, 13].map((x) => (
          <g key={x}>
            <circle cx={x} cy="0" r="6.8" fill="#ffffff" />
            <g className="moving-gaze">
              <circle cx={x} cy="0" r="4.6" fill="#33201c" />
              <circle cx={x + 1.6} cy="-1.8" r="1.4" fill="#ffffff" />
            </g>
          </g>
        ))}
      </g>
    </>
  );
}

function CatEar() {
  return (
    <>
      <path
        d="M-28 6C-32 -10 -33.5 -21 -31.5 -28C-31 -30.5 -28.5 -31 -26.5 -29.5C-20 -25.5 -12 -21 -6 -15Z"
        fill="#f0b368"
      />
      <path d="M-26 -8C-28 -14 -28.5 -19 -28 -22.5C-23 -20.5 -18 -18 -14 -15.5Z" fill="#e8aca0" />
    </>
  );
}

function DogHead() {
  return (
    <>
      <ellipse cx="0" cy="2" rx="28" ry="24" fill="#e0a15e" />
      <g className="fast-ear">
        <path d={dogEar} fill="#b9783c" />
      </g>
      <g transform="scale(-1 1)">
        <g className="fast-ear">
          <path d={dogEar} fill="#b9783c" />
        </g>
      </g>
      <path d="M-5 17H5V25C5 33 -5 33 -5 25Z" fill="#e5806f" className="fast-tongue" />
      <ellipse cx="0" cy="11" rx="13" ry="10" fill="#f6e3c4" />
      <ellipse cx="0" cy="6.5" rx="4.6" ry="3.3" fill="#33201c" />
      <path
        d="M0 10V13M-5.8 13C-4 17 -1 17 0 13C1 17 4 17 5.8 13"
        fill="none"
        stroke="#6d5139"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {[-11, 11].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-4" r="3.6" fill="#33201c" />
          <circle cx={x + 1.2} cy="-5.3" r="1.1" fill="#ffffff" />
        </g>
      ))}
    </>
  );
}

const dogEar = "M-17 -14C-31 -18 -36 -2 -33 13C-31 21 -23 19 -20 9Z";

/** The elephant of the Topic pictures in its parts. */
function Elephant() {
  return (
    <>
      <g className="big-tail">
        <path
          d="M132 82C147 82 151 93 148.5 106"
          fill="none"
          stroke="#76869f"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <ellipse cx="148" cy="110" rx="4.2" ry="7.5" fill="#4f5c74" transform="rotate(8 148 110)" />
      </g>
      <path
        d="M84 106H99V137C99 139.5 97.5 141 95 141H88C85.5 141 84 139.5 84 137ZM108 106H123V137C123 139.5 121.5 141 119 141H112C109.5 141 108 139.5 108 137Z"
        fill="#5f6d85"
      />
      <path
        d="M56 84C60 70 78 64 98 64C126 64 142 78 143 102V136C143 139 141 141 138 141H127C124 141 122 139 122 136V118C112 121 98 121 88 118V136C88 139 86 141 83 141H72C69 141 67 139 67 136V112C58 104 54 94 56 84Z"
        fill="#93a2b8"
      />
      <path
        d="M118 67.5C134 73 142.5 84 143 102V136C143 139 141 141 138 141H131C133 118 134 88 118 67.5Z"
        fill="#76869f"
      />
      <g className="big-head">
        <path
          d="M30 84C30 70 40 62 53 62C67 62 76 72 75 87C74 101 64 109 52 109C46 109 44 112 43 118C42 128 37 136 28 137C20 138 13 132 13 125C13 120 19 118 22 121C25 125 29 124 30 118C31 108 30 96 30 84Z"
          fill="#93a2b8"
        />
        <path
          d="M44 103C42 112 35.5 116.5 26 116.5C32.5 112 35 108 35.5 102.5C37 98 44 98.5 44 103Z"
          fill="#fff6e0"
        />
        <path
          d="M48 103.5C51 106 55 105.5 57.5 103"
          fill="none"
          stroke="#5f6d85"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <g className="big-ear">
          <path
            d="M57 72C68 60 87 66 89 83C91 100 80 112 69 109C59 105 52 84 57 72Z"
            fill="#76869f"
          />
          <path
            d="M63 76C70 69 81 73 82 84C83 95 77 102 71 101C65 98 60 85 63 76Z"
            fill="#d8a7a2"
          />
        </g>
        <g className="moving-eye">
          <circle cx="43" cy="83" r="3.6" fill="#33201c" />
          <circle cx="42" cy="81.8" r="1.1" fill="#ffffff" />
        </g>
      </g>
    </>
  );
}
