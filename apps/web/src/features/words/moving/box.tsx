/** The box of "Where things are". It stands on the point 0, 0. */
export function Box() {
  return (
    <>
      <rect x="-17" y="-26" width="34" height="26" rx="2" fill="#7fa3cf" />
      <path d="M-17 -8H17V-2Q17 0 15 0H-15Q-17 0 -17 -2Z" fill="#6488b8" />
      <rect x="-4" y="-26" width="8" height="12" fill="#f5e3b5" />
      <path d="M-19 -27H19" stroke="#4c6f9f" strokeWidth="4" strokeLinecap="round" />
    </>
  );
}
