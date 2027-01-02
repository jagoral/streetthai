import { useRouteContext } from "@tanstack/react-router";
import { ListPane } from "../../stage/list-stage.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { PlaceRows, usePlaceRows, usePlaceSteps } from "./place-rows.tsx";
import { phrasesName } from "./phrases-words.ts";
import { usePhrasesPlace } from "./use-phrases-place.ts";

export interface PlacesPaneProps {
  /** The row that is open: a place or `saved`. */
  openId: string | undefined;
  /** Keeps every row still, as while a payment runs. */
  waiting: boolean;
}

/** The list of Phrases beside a page that is not one of its own, as the Thailand Pass. */
export function PlacesPane({ openId, waiting }: PlacesPaneProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const rows = usePlaceRows(usePhrasesPlace());
  const step = usePlaceSteps(rows, openId);
  useStageKeys(waiting ? {} : { ArrowDown: step(1), ArrowUp: step(-1) });
  return (
    <ListPane title={phrasesName} openId={openId} memory={stage}>
      <PlaceRows rows={rows} openId={openId} waiting={waiting} />
    </ListPane>
  );
}
