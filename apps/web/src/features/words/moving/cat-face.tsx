/** The head of the cat, around the point 0. Its eyes are open until a drawing closes them. */
export function CatFace() {
  return (
    <>
      <path d="M-19 2C-23 -10 -23 -17 -21 -21C-15 -20 -8 -15 -3 -11Z" fill="#d9924a" />
      <path d="M19 2C23 -10 23 -17 21 -21C15 -20 8 -15 3 -11Z" fill="#d9924a" />
      <ellipse rx="20" ry="16" fill="#f0b368" />
      <g className="cat-features">
        <path
          d="M0 -15V-9M-5 -14V-10M5 -14V-10"
          stroke="#d9924a"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cy="6.5" rx="9" ry="7" fill="#fdf0d8" />
        <g className="cat-awake">
          <circle cx="-8.5" cy="-2" r="2.9" fill="#33201c" />
          <circle cx="8.5" cy="-2" r="2.9" fill="#33201c" />
          <circle cx="-7.6" cy="-3" r=".9" fill="#ffffff" />
          <circle cx="9.4" cy="-3" r=".9" fill="#ffffff" />
        </g>
        <path
          d="M-12 -2C-10 1 -7 1 -5 -2M5 -2C7 1 10 1 12 -2"
          fill="none"
          stroke="#33201c"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="cat-asleep"
        />
        <ellipse cy="3.5" rx="3" ry="2.2" fill="#d9705c" />
        <path
          d="M-4 8Q-2 10 0 8Q2 10 4 8"
          fill="none"
          stroke="#33201c"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}
