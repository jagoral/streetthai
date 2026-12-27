import { LyingCat } from "./lying-cat.tsx";

/** Its eyes close, and it breathes slowly. The second time it sleeps deeply, and the moon comes up. */
export function SleepCat() {
  return (
    <>
      <g transform="translate(62 -4)">
        <LyingCat />
      </g>
      <g fill="none" stroke="#6b8bb5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M46 -52H53L46 -44H53" className="sleep-z sleep-z-1" />
        <path d="M58 -64H67L58 -54H67" className="sleep-z sleep-z-2" />
        <path d="M74 -79H86L74 -66H86" className="sleep-z sleep-z-3" />
      </g>
      <g className="sleep-moon">
        <path
          d="M143 -80C132 -76 130 -60 140 -53C146 -49 153 -50 157 -54C146 -54 138 -66 143 -80Z"
          fill="#ffd83d"
        />
        <path
          d="M116 -70V-62M112 -66H120M126 -46V-40M123 -43H129"
          stroke="#f4c23c"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}
