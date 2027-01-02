import { Navigate, useHydrated, useRouteContext } from "@tanstack/react-router";
import { phrasePlaces } from "@streetthai/content/phrase-places";
import { where } from "../three-places/where.ts";
import type { LoadedPlace } from "./load-place.ts";
import { PlaceOnDesktop } from "./place-page.tsx";

export interface PhrasesOnDesktopProps {
  /** The place that stands beside the list when the Learner has opened none yet. */
  first: LoadedPlace;
}

/** Phrases on a laptop opens the place that stood on the stage last. */
export function PhrasesOnDesktop({ first }: PhrasesOnDesktopProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const last = stage.lastOpen.get("places");
  const isElsewhere = phrasePlaces.some(({ id }) => id === last) && last !== first.id;
  if (useHydrated() && isElsewhere && last !== undefined) {
    return <Navigate to={where.place} params={{ id: last }} state={true} replace />;
  }
  return <PlaceOnDesktop loaded={first} />;
}
