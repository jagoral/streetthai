/** The meadow on which the cat and the box of "Where things are" stand. */
export function Meadow() {
  return (
    <>
      <rect x="-20" y="-20" width="206" height="20" fill="var(--ground)" />
      <path d="M-20 -20H186" stroke="var(--ground-edge)" strokeWidth="2" />
    </>
  );
}
