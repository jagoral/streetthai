import { Ant } from "./ant.tsx";
import { CatFace } from "./cat-face.tsx";

const coat = "#f0b368";
const dark = "#d9924a";
const firstPrints = [30, 44, 58, 72] as const;
const nextPrints = [86, 98, 110, 122] as const;

/** The cat walks along a sandy path in its red shoes and leaves footprints. The second time an ant follows it. */
export function WalkCat() {
  return (
    <>
      <rect x="-20" y="-17" width="206" height="17" fill="#f1e6cd" />
      <path d="M-20 -17H186" stroke="#d8c69f" strokeWidth="2" />
      <Prints at={firstPrints} className="walk-first" />
      <Prints at={nextPrints} className="walk-next" />
      <g className="walk-follows">
        <g transform="translate(0 -8)">
          <Ant />
        </g>
      </g>
      <g className="walk-way">
        <ellipse cx="0" cy="-6" rx="18" ry="2.6" className="moving-shadow" />
        <g className="walk-bob">
          <path
            d="M-9 -26C-22 -24 -21 -38 -26 -42"
            fill="none"
            stroke={dark}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <Arm colour={dark} className="walk-back" />
          <Leg colour={dark} className="walk-ahead" />
          <ellipse cx="0" cy="-37" rx="12" ry="12.500" fill={coat} />
          <Leg colour={coat} className="walk-back" />
          <Arm colour={dark} className="walk-ahead" />
          <g transform="translate(3 -58) scale(.9)">
            <CatFace />
          </g>
        </g>
      </g>
    </>
  );
}

interface PrintsProps {
  at: readonly number[];
  className: string;
}

function Prints({ at, className }: PrintsProps) {
  return (
    <g className={className}>
      {at.map((x, index) => (
        <path
          key={x}
          d={`M${x - 5} ${index % 2 === 0 ? -5 : -10}h2.500m2.500 0h4`}
          stroke="#c3a871"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

interface LimbProps {
  colour: string;
  className: string;
}

function Leg({ colour, className }: LimbProps) {
  return (
    <g transform="translate(0 -26)">
      <g className={className}>
        <path d="M0 0V15" stroke={colour} strokeWidth="7" strokeLinecap="round" />
        <path d="M-4.500 12H4C5 15 11 15 11 20H-4.500Z" fill="#d6453d" />
        <path d="M-5 20H11.500" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
}

function Arm({ colour, className }: LimbProps) {
  return (
    <g transform="translate(0 -42)">
      <g className={className}>
        <path d="M0 0L2 15" stroke={colour} strokeWidth="5.500" strokeLinecap="round" />
      </g>
    </g>
  );
}
