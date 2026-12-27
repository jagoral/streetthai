/** The drum of "noisy" and of "quiet", on the point 0, 0. Its sound goes out to both sides. */
export function Drum() {
  return (
    <>
      <path
        d="M-31 -38Q-39 -26 -31 -14M-41 -46Q-53 -26 -41 -6M31 -38Q39 -26 31 -14M41 -46Q53 -26 41 -6"
        fill="none"
        stroke="#d6453d"
        strokeWidth="5"
        strokeLinecap="round"
        className="drum-sound"
      />
      <path d="M-22 -24V-5C-22 2 22 2 22 -5V-24Z" fill="#d9705c" />
      <path
        d="M-22 -20L-11 -1L0 -18L11 -1L22 -20"
        fill="none"
        stroke="#fdf0d8"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse cy="-24" rx="23" ry="6" fill="#fdf0d8" stroke="#b9553f" strokeWidth="2.500" />
    </>
  );
}
