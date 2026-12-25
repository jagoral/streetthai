export interface ChevronProps {
  direction: keyof typeof chevronPaths;
  className: string;
}

/**
 * A decorative line chevron: `forward` ends a row that opens a screen, `back` leads a link back.
 */
export function Chevron({ direction, className }: ChevronProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`chevron ${className}`}>
      <path d={chevronPaths[direction]} />
    </svg>
  );
}

const chevronPaths = {
  forward: "M9 6l6 6-6 6",
  back: "M15 18l-6-6 6-6",
} as const;
