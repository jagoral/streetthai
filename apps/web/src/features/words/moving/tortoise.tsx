export interface TortoiseProps {
  hasHeadband?: boolean;
}

/** It stands on the line 0 and looks to the right. */
export function Tortoise({ hasHeadband = false }: TortoiseProps) {
  return (
    <>
      <ellipse cx="4" cy="0" rx="34" ry="3.5" className="moving-shadow" />
      <path d="M-24 -9L-31 -6L-24 -5Z" fill="#c9c27a" />
      <rect
        x="-17"
        y="-10"
        width="10"
        height="10"
        rx="4"
        fill="#b0a862"
        className="tortoise-back"
      />
      <rect
        x="10"
        y="-10"
        width="10"
        height="10"
        rx="4"
        fill="#c9c27a"
        className="tortoise-front"
      />
      <g className="tortoise-head">
        <path
          d="M14 -14C22 -14 24 -26 31 -27C39 -28 41 -17 35 -14C30 -12 24 -7 14 -7Z"
          fill="#c9c27a"
        />
        <path
          d="M33 -16.5Q36 -15.5 37.5 -17"
          fill="none"
          stroke="#6b6535"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <g className="tortoise-eye">
          <circle cx="33" cy="-21" r="2.2" fill="#1d2430" />
          <circle cx="33.8" cy="-21.8" r=".8" fill="#ffffff" />
        </g>
        {hasHeadband && (
          <>
            <path
              d="M27.5 -23Q32 -26.500 38.500 -24L38 -27Q32 -29.500 28 -26.500Z"
              fill="#e2583e"
            />
            <path
              d="M28 -24.500L21 -29M28 -24.500L20 -24"
              stroke="#e2583e"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        )}
      </g>
      <path d="M-26 -9C-26 -30 -13 -36 -2 -36S22 -30 22 -9Z" fill="#7f9d5a" />
      <path d="M-26 -9H22V-7Q22 -5 19 -5H-23Q-26 -5 -26 -7Z" fill="#5f7a40" />
      <path d="M-10 -11L-14 -21L-6 -30H3L10 -21L6 -11Z" fill="#9ab872" />
    </>
  );
}
