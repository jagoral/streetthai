import { PlacePage, WayBack, placeTitleClassName } from "../three-places/place-parts.tsx";
import { PhrasesDesktop } from "./phrases-desktop.tsx";
import { practiseName } from "./phrases-words.ts";
import { PractiseContent } from "./practise-content.tsx";
import { toPhrases } from "./to-phrases.ts";
import { usePhrasesPlace } from "./use-phrases-place.ts";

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

export function PractiseOnDesktop() {
  const place = usePhrasesPlace();
  return (
    <PhrasesDesktop place={place} openId="practise" title={practiseName} hasVoice={false}>
      <PractiseContent place={place} />
    </PhrasesDesktop>
  );
}
