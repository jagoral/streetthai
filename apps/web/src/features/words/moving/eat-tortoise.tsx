import { Tortoise } from "./tortoise.tsx";

/** It bites into a leaf, bite after bite, until only the stalk is left. */
export function EatTortoise() {
  return (
    <>
      <mask id="eat-bites" maskUnits="userSpaceOnUse" x="90" y="-86" width="80" height="86">
        <rect x="90" y="-86" width="80" height="86" fill="#ffffff" />
        <circle cx="112" cy="-40" r="11" className="eat-bite eat-bite-1" />
        <circle cx="120" cy="-26" r="12" className="eat-bite eat-bite-2" />
        <circle cx="118" cy="-57" r="15" className="eat-bite eat-bite-3" />
        <circle cx="134" cy="-38" r="17" className="eat-bite eat-bite-4" />
        <circle cx="146" cy="-60" r="23" className="eat-bite eat-bite-5" />
        <circle cx="148" cy="-28" r="24" className="eat-bite eat-bite-6" />
      </mask>
      <g mask="url(#eat-bites)" className="eat-leaf">
        <path
          d="M140 -10C112 -14 102 -34 112 -52C120 -66 140 -70 158 -74C164 -52 164 -22 140 -10Z"
          fill="#8fbf4a"
        />
        <path
          d="M150 -64C140 -46 134 -30 137 -12M143 -52L128 -52M138 -38L120 -34M144 -50L155 -44M138 -34L150 -26"
          fill="none"
          stroke="#6f9a34"
          strokeWidth="2.400"
          strokeLinecap="round"
        />
      </g>
      <path d="M137 -14L136 -2" stroke="#6f9a34" strokeWidth="4.500" strokeLinecap="round" />
      <g transform="translate(52 -3) scale(1.600)">
        <g className="eat-reach">
          <Tortoise />
        </g>
      </g>
      <g fill="#8fbf4a" className="eat-crumbs">
        <circle cx="112" cy="-14" r="2.200" />
        <circle cx="119" cy="-8" r="1.700" />
        <circle cx="106" cy="-7" r="1.500" />
      </g>
    </>
  );
}
