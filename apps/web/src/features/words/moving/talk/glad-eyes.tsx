export interface GladEyesProps {
  /** The colour of the face around the eyes. */
  lid: string;
}

/** Two eyes shut with joy. They cover open ones, and lie around the middle between them. */
export function GladEyes({ lid }: GladEyesProps) {
  return (
    <>
      <ellipse cx="-6.300" rx="4.200" ry="4.300" fill={lid} />
      <ellipse cx="6.200" rx="4.200" ry="4.300" fill={lid} />
      <path
        d="M-9.300 1Q-6.300 -3.500 -3.300 1M3.200 1Q6.200 -3.500 9.200 1"
        fill="none"
        stroke="#33201c"
        strokeWidth="1.900"
        strokeLinecap="round"
      />
    </>
  );
}
