import { logoPaths } from "../lib/logo-paths.ts";

export interface LogoMarkProps {
  className?: string;
}

/**
 * The StreetThai mark without a tile (ADR-0004): the ringed letter in the current text color with the red
 * ball in its ring, cropped to the ink.
 */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg aria-hidden="true" viewBox="16 23 88 70" className={className}>
      <path fill="currentColor" d={logoPaths.letter} />
      <path fill="var(--brand-red)" d={logoPaths.ball} />
    </svg>
  );
}
