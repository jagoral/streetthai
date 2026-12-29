export interface BoxingGloveProps {
  colour: string;
}

/** At the end of an arm that hangs down, with the hand at 0, 0. */
export function BoxingGlove({ colour }: BoxingGloveProps) {
  return (
    <>
      <rect x="-4.300" y="-6" width="8.600" height="3.800" rx="1.300" fill="#ffffff" />
      <path d="M-5 -2.500H5V3Q5 9 0 9T-5 3Z" fill={colour} />
      <path
        d="M4.500 -1Q8.500 1 5 4.500"
        fill={colour}
        stroke="#1d2430"
        strokeOpacity=".25"
        strokeWidth=".9"
      />
    </>
  );
}
