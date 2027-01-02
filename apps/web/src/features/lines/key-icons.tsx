export interface KeyIconProps {
  className: string;
}

/** Two arrows that go apart: the line grows over the whole screen. */
export function ShowIcon({ className }: KeyIconProps) {
  return (
    <svg {...strokes} className={className}>
      <path d="M14 4.5h5.5V10M19.5 4.5l-6.5 6.5M10 19.5H4.5V14M4.5 19.5l6.5-6.5" />
    </svg>
  );
}

export function SlowerIcon({ className }: KeyIconProps) {
  return (
    <svg {...strokes} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 6v6l3.5 2" />
    </svg>
  );
}

const strokes = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
