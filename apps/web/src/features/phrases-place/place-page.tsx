import { phrasePlace } from "@streetthai/content/phrase-places";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect } from "react";
import { PlacePage, WayBack, placeTitleClassName } from "../three-places/place-parts.tsx";
import { toPhrases } from "./to-phrases.ts";
import type { LoadedPlace } from "./load-place.ts";
import { PhrasesDesktop } from "./phrases-desktop.tsx";
import { PlaceContent } from "./place-content.tsx";
import { usePhrasesPlace } from "./use-phrases-place.ts";

export interface LoadedPlaceProps {
  loaded: LoadedPlace;
}

/** One place on a phone, such as "Eat and drink". */
export function PlaceOnPhone({ loaded: { id, title, lines, dishes } }: LoadedPlaceProps) {
  const place = usePhrasesPlace();
  return (
    <PlacePage>
      <WayBack to={toPhrases} note="AI voice" />
      <h1 tabIndex={-1} className={placeTitleClassName}>
        {title}
      </h1>
      <PlaceContent shown={phrasePlace(id)} place={place} brought={lines} dishes={dishes} />
    </PlacePage>
  );
}

/** One place on a laptop, beside the list of all of them. Phrases opens with it the next time. */
export function PlaceOnDesktop({ loaded: { id, title, lines, dishes } }: LoadedPlaceProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const place = usePhrasesPlace();
  useEffect(() => {
    stage.lastOpen.set("places", id);
  }, [id, stage]);
  return (
    <PhrasesDesktop place={place} openId={id} title={title} hasVoice>
      <PlaceContent
        key={id}
        shown={phrasePlace(id)}
        place={place}
        brought={lines}
        dishes={dishes}
      />
    </PhrasesDesktop>
  );
}
