import { Tortoise } from "./tortoise.tsx";

/** It stands at a bus stop, and only the time moves. The second time a flower grows beside it. */
export function WaitTortoise() {
  return (
    <>
      <path d="M-10 -5H176" stroke="var(--ground-edge)" strokeWidth="2.500" />
      <rect x="-10" y="-4" width="186" height="6" fill="var(--ground)" />
      <path d="M34 -5V-46" stroke="#506e98" strokeWidth="4.500" strokeLinecap="round" />
      <circle cx="34" cy="-62" r="21" fill="#506e98" />
      <circle cx="34" cy="-62" r="17" fill="#ffffff" />
      <path
        d="M34 -76V-73M34 -51V-48M20 -62H23M45 -62H48"
        stroke="#93a2b8"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <path
        d="M34 -62V-71"
        stroke="#33201c"
        strokeWidth="3.200"
        strokeLinecap="round"
        className="wait-hour"
      />
      <path
        d="M34 -62V-75"
        stroke="#e2583e"
        strokeWidth="2.200"
        strokeLinecap="round"
        className="wait-minute"
      />
      <path d="M144 -5V-52" stroke="#76869f" strokeWidth="4.500" strokeLinecap="round" />
      <rect x="126" y="-82" width="36" height="32" rx="6" fill="#4b8fd0" />
      <rect x="132" y="-76" width="24" height="17" rx="3.500" fill="#ffffff" />
      <path d="M135 -72.500H142V-67H135ZM146 -72.500H153V-67H146Z" fill="#4b8fd0" />
      <circle cx="138" cy="-58" r="2.800" fill="#ffffff" />
      <circle cx="150" cy="-58" r="2.800" fill="#ffffff" />
      <g transform="translate(91 -6) scale(1.050)">
        <Tortoise />
      </g>
      <g className="wait-flower">
        <path
          d="M56 -5V-24M56 -12C51 -13 49 -16 48 -19"
          fill="none"
          stroke="#7f9d42"
          strokeWidth="2.400"
          strokeLinecap="round"
        />
        <circle cx="56" cy="-28" r="6.500" fill="#e9836b" />
        <circle cx="56" cy="-28" r="2.600" fill="#ffd83d" />
      </g>
    </>
  );
}
