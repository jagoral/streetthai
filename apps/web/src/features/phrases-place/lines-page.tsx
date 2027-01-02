import { PlacePage, WayBack, placeTitleClassName } from "../three-places/place-parts.tsx";
import type { LineShow } from "./line-show.parse.ts";
import { LinesContent } from "./lines-content.tsx";
import { PhrasesDesktop } from "./phrases-desktop.tsx";
import { showNames, yourLines } from "./phrases-words.ts";
import { toPhrases } from "./to-phrases.ts";
import { usePhrasesPlace } from "./use-phrases-place.ts";

export interface LinesPageProps {
  show: LineShow;
}

/** "Your lines" on a phone: one page with three chips, and the way back to where the Learner came from. */
export function LinesOnPhone({ show }: LinesPageProps) {
  return (
    <PlacePage>
      <WayBack to={toPhrases} note="AI voice" />
      <h1 tabIndex={-1} className={placeTitleClassName}>
        {yourLines}
      </h1>
      <LinesContent show={show} place={usePhrasesPlace()} hasChips />
    </PlacePage>
  );
}

/** One set of them on a laptop. Its list has the learned and the saved ones, so the chips stand over the newest alone. */
export function LinesOnDesktop({ show }: LinesPageProps) {
  const place = usePhrasesPlace();
  const isLately = show === "lately";
  return (
    <PhrasesDesktop
      place={place}
      openId={isLately ? undefined : show}
      title={isLately ? yourLines : showNames[show]}
      hasVoice
    >
      <LinesContent show={show} place={place} hasChips={isLately} />
    </PhrasesDesktop>
  );
}
