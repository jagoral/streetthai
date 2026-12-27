export interface PlaceArrowProps {
  d: string;
}

/** The red arrow that shows a way. It comes with the voice. */
export function PlaceArrow({ d }: PlaceArrowProps) {
  return (
    <path
      d={d}
      fill="none"
      stroke="#d6453d"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="place-sign"
    />
  );
}
