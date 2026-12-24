/** The decorative mark of an empty Saved: the ball rides once round a bookmark and rests at its start. */
export function EmptyBookmark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 112" className="w-22" fill="none">
      <path
        d="M20 20h50a10 10 0 0 1 10 10v70L50 78 20 100V20"
        className="stroke-stroke-locked"
        strokeWidth={11}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={20}
        cy={20}
        r={13}
        strokeWidth={5.5}
        className="fill-background stroke-foreground motion-safe:animate-bookmark-ride"
      />
    </svg>
  );
}
