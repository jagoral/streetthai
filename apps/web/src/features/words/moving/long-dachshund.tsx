const coat = "#c17742";
const shade = "#a15e31";
const belly = "#b26a38";
const paw = "#efc48c";

/** Its front half walks away while the back stands still. Then its head comes round to its own tail. */
export function LongDachshund() {
  return (
    <g className="long-size">
      <g className="long-back">
        <ellipse cx="14" cy="0" rx="22" ry="4" className="moving-shadow" />
        <g className="long-tail">
          <path
            d="M4 -37C-7 -40 -15 -50 -19 -63"
            fill="none"
            stroke={shade}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        </g>
        <Leg x={18} isFar />
        <path d="M24 -47H14C-6 -47 -6 -13 14 -13H24Z" fill={coat} />
        <path d="M24 -19H2.500C5 -15 9 -13 14 -13H24Z" fill={belly} />
        <g className="long-middle">
          <path d="M14 -47H46V-18.800H14Z" fill={coat} />
          <path d="M14 -19H46V-13H14Z" fill={belly} />
        </g>
        <Leg x={9} />
        <g className="long-front">
          <Front />
        </g>
      </g>
      <g className="long-return">
        <path d="M-240 -47H42V-18.800H-240Z" fill={coat} />
        <path d="M-240 -19H42V-13H-240Z" fill={belly} />
        <Front />
      </g>
    </g>
  );
}

function Front() {
  return (
    <>
      <ellipse cx="50" cy="0" rx="24" ry="4" className="moving-shadow" />
      <Leg x={53} isFar className="long-step long-step-far" />
      <path d="M40 -47H46C66 -47 66 -13 46 -13H40Z" fill={coat} />
      <path d="M40 -19H57.500C55 -15 51 -13 46 -13H40Z" fill={belly} />
      <Leg x={41} className="long-step" />
      <g className="long-head">
        <path d="M38 -40C42 -58 50 -74 64 -78L80 -57C72 -52 66 -38 58 -24Z" fill={coat} />
        <path
          d="M69 -85C82 -86 88 -78 96 -74L112 -68C118 -66 118 -58 111 -57L86 -55C75 -54 61 -56 59 -67C58 -78 61 -84 69 -85Z"
          fill={coat}
        />
        <path
          d="M84 -64C94 -65 104 -62 114 -60C113 -58 112 -57 110 -57L86 -55C78 -55 78 -63 84 -64Z"
          fill={paw}
        />
        <ellipse cx="113" cy="-66" rx="4.8" ry="4.2" fill="#33201c" />
        <path
          d="M90 -60C96 -58 102 -58.5 107 -60"
          fill="none"
          stroke="#6d4a30"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M65 -83C53 -86 45 -73 46 -57C47 -43 57 -39 63 -46C70 -55 71 -74 65 -83Z"
          fill="#87492a"
        />
        <g className="long-eye">
          <circle cx="80" cy="-73" r="3.3" fill="#33201c" />
          <circle cx="81.2" cy="-74.2" r="1.1" fill="#ffffff" />
        </g>
      </g>
    </>
  );
}

interface LegProps {
  x: number;
  isFar?: boolean;
  className?: string;
}

function Leg({ x, isFar = false, className }: LegProps) {
  return (
    <g transform={`translate(${x} -19)`}>
      <g className={className}>
        <path
          d="M-8 -5C-8 -14 8 -14 7.500 -4L6 12H9C13 12 13 19 9 19H-4C-6 19 -6 17 -6 15Z"
          fill={isFar ? shade : coat}
        />
        {!isFar && <path d="M-6 14H11.5C12.5 17 11 19 9 19H-4C-6 19 -6 17 -6 14Z" fill={paw} />}
      </g>
    </g>
  );
}
