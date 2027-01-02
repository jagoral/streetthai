export interface MangoProps {
  hasLeaf?: boolean;
}

/** It lies on the line 15. */
export function Mango({ hasLeaf = false }: MangoProps) {
  return (
    <>
      <path
        d="M4.500 -16.500C14 -16 18.500 -6 14 3C9.500 11.500 -3 16.500 -12.500 14C-16 12.500 -15.500 9 -12.800 6.200C-10 3 -12.500 -1.500 -10 -7.500C-7.500 -13 -1.500 -16.500 4.500 -16.500Z"
        fill="#ffb938"
      />
      <path
        d="M14 3C9.500 11.500 -3 16.500 -12.500 14C-15 13 -15.300 11 -14.500 9C-4 10.500 8 5.500 14 -6.500C16.500 -3.500 16 -.5 14 3Z"
        fill="#ee8f2a"
      />
      {hasLeaf && <path d="M3.500 -16L2.500 -20.500L5 -21L6 -16Z" fill="#8c5a4e" />}
      {hasLeaf && (
        <path
          d="M3.800 -20C-1 -25.500 -7.500 -25 -10.500 -21.500C-6 -17.500 -.5 -17 3.800 -20Z"
          fill="#5ea845"
        />
      )}
    </>
  );
}
