export interface ShirtProps {
  colour: string;
}

/** Worn on the chest of a body. */
export function Shirt({ colour }: ShirtProps) {
  return (
    <path
      d="M-8 -24.500Q0 -28 8 -24.500Q12 -16 11.500 -4Q0 0 -11.500 -4Q-12 -16 -8 -24.500Z"
      fill={colour}
    />
  );
}
