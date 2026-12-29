export interface NoteProps {
  colour: string;
  isPair?: boolean;
}

/** A note of music around the point 0. */
export function Note({ colour, isPair = false }: NoteProps) {
  return isPair ? (
    <>
      <path
        d="M-5 5V-7L6 -9V3"
        fill="none"
        stroke={colour}
        strokeWidth="2.200"
        strokeLinejoin="round"
      />
      <path d="M-5 -6L6 -8" stroke={colour} strokeWidth="4" />
      <ellipse
        cx="-7.500"
        cy="5.500"
        rx="3.600"
        ry="2.800"
        fill={colour}
        transform="rotate(-18 -7.500 5.500)"
      />
      <ellipse
        cx="3.500"
        cy="3.500"
        rx="3.600"
        ry="2.800"
        fill={colour}
        transform="rotate(-18 3.500 3.500)"
      />
    </>
  ) : (
    <>
      <path
        d="M2 5V-9Q3 -5 7.500 -4"
        fill="none"
        stroke={colour}
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <ellipse
        cx="-.800"
        cy="5.500"
        rx="3.800"
        ry="3"
        fill={colour}
        transform="rotate(-18 -.800 5.500)"
      />
    </>
  );
}
