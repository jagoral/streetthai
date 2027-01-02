/** The body of the cat that stands on the line 0, without its arms and its head. */
export function CatBody() {
  return (
    <>
      <path
        d="M-9 -12C-22 -10 -24 -22 -21 -30"
        fill="none"
        stroke="#d9924a"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M-6 -14V-4M6 -14V-4" stroke="#f0b368" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="-7.500" cy="-2.500" rx="6" ry="3" fill="#f0b368" />
      <ellipse cx="7.500" cy="-2.500" rx="6" ry="3" fill="#f0b368" />
      <ellipse cy="-23" rx="13" ry="13.500" fill="#f0b368" />
      <ellipse cy="-20" rx="7.500" ry="8.500" fill="#fdf0d8" />
    </>
  );
}

/** They hang half down: the cat has seen this before. */
export function HalfLids() {
  return (
    <g className="table-lids cat-features">
      <path d="M-12.500 -6H-4.500V-2.300H-12.500ZM4.500 -6H12.500V-2.300H4.500Z" fill="#f0b368" />
      <path
        d="M-12 -2.300H-5M5 -2.300H12"
        stroke="#33201c"
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </g>
  );
}
