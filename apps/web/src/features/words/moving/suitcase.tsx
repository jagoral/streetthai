export interface SuitcaseProps {
  coat: string;
  shade: string;
  strap: string;
}

/** A small suitcase without its handle. It stands on the point 0, 0. */
export function Suitcase({ coat, shade, strap }: SuitcaseProps) {
  return (
    <>
      <rect x="-13" y="-18" width="26" height="18" rx="3" fill={coat} />
      <path d="M-13 -5H13V-3Q13 0 10 0H-10Q-13 0 -13 -3Z" fill={shade} />
      <path d="M-7 -18V0M7 -18V0" stroke={strap} strokeWidth="2.2" />
    </>
  );
}

export function SuitcaseHandle({ strap }: Pick<SuitcaseProps, "strap">) {
  return (
    <path
      d="M-5 -18V-23H5V-18"
      fill="none"
      stroke={strap}
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
  );
}

export const purple: SuitcaseProps = { coat: "#a08bc4", shade: "#7f6aa6", strap: "#5d4a7a" };
