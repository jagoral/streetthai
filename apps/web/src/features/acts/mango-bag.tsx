import type { CSSProperties } from "react";

/** A tied bag with a mango in it, cut from paper. It stands on the point 0 and is 44 wide and 71 high. */
export function MangoBag() {
  return (
    <>
      <path d="M-5 -56L-13 -70L-1 -63L10 -71L6 -56Z" fill="#c4d9ea" />
      <path
        d="M-5 -56C-10 -46 -22 -40 -22 -20V-5Q-22 0 -17 0H17Q22 0 22 -5V-20C22 -40 10 -46 5 -56Z"
        fill="#c4d9ea"
      />
      <path d="M5 -56C10 -46 22 -40 22 -20V-5Q22 0 17 0H11C17 -12 16 -40 5 -56Z" fill="#a3bfd8" />
      <path
        d="M8 -33C17 -32 20 -22 15 -13C10 -5 -2 -3 -11 -6C-15 -7.500 -18 -10 -17 -13C-12 -14 -13 -22 -8 -27C-4 -32 2 -34 8 -33Z"
        fill="#ffb938"
        style={skin}
      />
      <path
        d="M8 -33C17 -32 20 -22 15 -13C10 -5 -2 -3 -11 -6C0 -7 8 -12 10 -20C11.500 -25 11 -30 8 -33Z"
        fill="#ee8f2a"
        style={shade}
      />
      <path d="M8 -33L9 -39" stroke="#8c5a4e" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 -37C3 -43 -4 -42 -7 -39C-3 -34 4 -33 8 -37Z" fill="#6b8a3e" />
      <rect x="-8" y="-59" width="16" height="6.500" rx="3.200" fill="#e9836b" />
    </>
  );
}

/** A colour that gets another one in the evening, as in the pictures of the street. */
export function inEvening(day: string, evening: string): CSSProperties {
  return { fill: `var(--street-day, ${day})var(--street-night, ${evening})` };
}

const skin = inEvening("#ffb938", "#ffdd73");
const shade = inEvening("#ee8f2a", "#eda257");
