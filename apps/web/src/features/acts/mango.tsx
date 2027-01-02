export interface MangoProps {
  hasLeaf?: boolean;
}

/** A mango that stands on the line 0. */
export function Mango({ hasLeaf = false }: MangoProps) {
  return (
    <g transform="translate(0 -14.5)">
      <path
        d="M4.5 -16.5C14 -16 18.5 -6 14 3C9.5 11.5 -3 16.5 -12.5 14C-16 12.5 -15.5 9 -12.8 6.2C-10 3 -12.5 -1.5 -10 -7.5C-7.5 -13 -1.5 -16.5 4.5 -16.5Z"
        fill="#ffb938"
      />
      <path
        d="M14 3C9.5 11.5 -3 16.5 -12.5 14C-15 13 -15.3 11 -14.5 9C-4 10.5 8 5.5 14 -6.5C16.5 -3.5 16 -.5 14 3Z"
        fill="#ee8f2a"
      />
      {hasLeaf && <path d="M3.5 -16L2.5 -20.5L5 -21L6 -16Z" fill="#8c5a4e" />}
      {hasLeaf && (
        <path d="M3.8 -20C-1 -25.5 -7.5 -25 -10.5 -21.5C-6 -17.5 -.5 -17 3.8 -20Z" fill="#5ea845" />
      )}
    </g>
  );
}
