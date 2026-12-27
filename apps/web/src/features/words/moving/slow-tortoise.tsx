import { Tortoise } from "./tortoise.tsx";

/** It wants to win, and moves by the length of its own head. A snail overtakes it. */
export function SlowTortoise() {
  return (
    <>
      <path d="M160 -5V-36" stroke="#8f6038" strokeWidth="2" strokeLinecap="round" />
      <path d="M160 -36L145 -31L160 -26Z" fill="#e2583e" />
      <g className="slow-walk">
        <g transform="translate(38 -5)">
          <Tortoise hasHeadband />
        </g>
      </g>
      <g className="slow-snail">
        <g transform="translate(124 -2)">
          <ellipse cx="0" cy="0" rx="17" ry="2" className="moving-shadow" />
          <g className="slow-slide">
            <path d="M-15 0Q-14 -5 -6 -5H8Q9 -14 14 -15Q19 -15 18 -9Q17 0 9 0Z" fill="#e8c9a0" />
            <path
              d="M14 -14L13 -21M17 -14L19 -20"
              stroke="#e8c9a0"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="13" cy="-21.500" r="1.7" fill="#33201c" />
            <circle cx="19" cy="-20.500" r="1.7" fill="#33201c" />
            <circle cx="-1" cy="-11" r="9.5" fill="#d98f8a" />
            <path
              d="M-1 -11a2 2 0 0 1 3.500 1a4.500 4.500 0 0 1 -8 1.500a6 6 0 0 1 9 -7.500"
              fill="none"
              stroke="#b56a66"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </g>
        </g>
      </g>
    </>
  );
}
