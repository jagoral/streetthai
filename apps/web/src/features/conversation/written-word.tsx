import { usualScale } from "../about-you/own-name.ts";

export interface WrittenWordProps {
  children: string;
}

/**
 * A word that the Learner wrote, as on the card with their name: in the type of the interface, because it is no
 * Sound Spelling. The words around it set the baseline.
 */
export function WrittenWord({ children }: WrittenWordProps) {
  return (
    <span dir="auto" className="font-interface font-medium" style={{ fontSize: `${usualScale}em` }}>
      {children}
    </span>
  );
}
