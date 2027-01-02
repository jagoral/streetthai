import { PlacePage, WayBack, placeTitleClassName } from "../three-places/place-parts.tsx";
import { PhrasesDesktop } from "./phrases-desktop.tsx";
import { PractiseContent, practiseName } from "./practise-content.tsx";
import { toPhrases } from "./to-phrases.ts";
import { usePhrasesPlace } from "./use-phrases-place.ts";

/** "Listen and practise" on a phone. */
export function PractiseOnPhone() {
  return (
    <PlacePage>
      <WayBack to={toPhrases} />
      <h1 tabIndex={-1} className={placeTitleClassName}>
        {practiseName}
      </h1>
      <PractiseContent place={usePhrasesPlace()} />
    </PlacePage>
  );
}

/** "Listen and practise" on a laptop, beside the list. */
export function PractiseOnDesktop() {
  const place = usePhrasesPlace();
  return (
    <PhrasesDesktop place={place} openId="practise" title={practiseName} hasVoice={false}>
      <PractiseContent place={place} />
    </PhrasesDesktop>
  );
}
