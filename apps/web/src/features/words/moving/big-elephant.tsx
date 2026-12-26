import { Elephant } from "./elephant.tsx";

/** It grows, and then it outgrows its row and has to bend down to look in. */
export function BigElephant() {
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
