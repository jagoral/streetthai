import { bahtParts } from "./price-format.ts";

export interface BahtProps {
  amount: number;
}

/** A price in the interface font, with the baht sign that it lacks from the Thai font. */
export function Baht({ amount }: BahtProps) {
  const { sign, number } = bahtParts(amount);
  return (
    <>
      <span className="font-thai text-[1.1em] leading-none font-normal">{sign}</span>
      {number}
    </>
  );
}
