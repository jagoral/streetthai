const coat = "#f0b368";
const dark = "#d9924a";

/** It stands on the line 0 and looks away. */
export function CatFromBehind() {
  return (
    <>
      <ellipse cx="0" cy="0" rx="17" ry="2.4" className="moving-shadow" />
      <rect x="-12" y="-15" width="9" height="15" rx="4" fill={dark} className="cat-leg" />
      <rect x="3" y="-15" width="9" height="15" rx="4" fill={dark} className="cat-leg" />
      <path d="M-14 -47L-12 -58L-3 -51ZM14 -47L12 -58L3 -51Z" fill={dark} />
      <ellipse cx="0" cy="-43" rx="14.500" ry="11.500" fill={coat} />
      <path
        d="M-15 -20C-15 -34 -9 -39 0 -39S15 -34 15 -20C15 -10 9 -7 0 -7S-15 -10 -15 -20Z"
        fill={coat}
      />
      <path
        d="M0 -52V-47M-5 -51.500V-48M5 -51.500V-48M-6 -31H6M-7.500 -26H7.500"
        fill="none"
        stroke={dark}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M0 -12C11 -13 21 -19 19 -32C18 -39 22 -44 26 -42"
        fill="none"
        stroke={dark}
        strokeWidth="5.500"
        strokeLinecap="round"
        className="cat-tail"
      />
    </>
  );
}
