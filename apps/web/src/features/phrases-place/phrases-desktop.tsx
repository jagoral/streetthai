import { phrasePlaces } from "@streetthai/content/phrase-places";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useHere, type WayBack } from "../../lib/came-from.tsx";
import { ListPane, ListStage } from "../../stage/list-stage.tsx";
import { StageFrame } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageScroll } from "../../stage/stage-scroll.ts";
import { PassNoticeInList } from "../topics/pass-notice-in-list.tsx";
import { passNotice } from "../topics/pass-notice.ts";
import { Shelf } from "../shelf/shelf.tsx";
import { ShelfPlays } from "../shelf/shelf-play.tsx";
import { StageBack } from "../three-places/stage-back.tsx";
import { useTappedAgain } from "../three-places/tapped-again.ts";
import { WordField } from "../words/word-field.tsx";
import { FirstResult } from "./first-result.tsx";
import { hasNothing } from "./find-in-place.ts";
import { phrasesName } from "./phrases-words.ts";
import { PlaceRows, usePlaceRows, usePlaceSteps } from "./place-rows.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";
import { usePlaceSearch } from "./use-place-search.tsx";

export interface PhrasesDesktopProps {
  place: PhrasesPlace;
  /** The row that is open: a place, `learned`, `saved` or `practise`. */
  openId: string | undefined;
  /** What the stage is called. */
  title: string;
  /** Whether lines play on the stage. */
  hasVoice: boolean;
  /** What stands in the place of the title, such as a picture beside it. */
  head?: ReactNode;
  /** Where a page that lies deeper than the rows of the list leads back. */
  back?: WayBack | undefined;
  children: ReactNode;
}

/**
 * Phrases on a laptop: the list with the own lines, the places and the rest, and the open one on the stage. While the
 * Learner types, the results stand in the list and the first of them on the stage.
 */
export function PhrasesDesktop({
  place,
  openId,
  title,
  hasVoice,
  head,
  back,
  children,
}: PhrasesDesktopProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const search = usePlaceSearch(place);
  const field = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const rows = usePlaceRows(place);
  const isFinding = search.found !== undefined;
  const first = isFinding && !hasNothing(search.found) ? search.found : undefined;
  const toField = () => field.current?.querySelector("input")?.focus();
  const step = usePlaceSteps(rows, openId);
  const isUrgent = phrasePlaces.find(({ id }) => id === openId)?.isUrgent === true;
  const here = useHere(phrasesName);
  const notice = passNotice(place.listAccess);
  const scroller = useScrollOf(`places/${title}`);
  const router = useRouter();
  useTappedAgain(toField);
  useEffect(() => {
    if (router.state.location.state.opensSearch === true)
      field.current?.querySelector("input")?.focus();
  }, [router]);
  useStageKeys(
    isFinding ? { "/": toField } : { ArrowDown: step(1), ArrowUp: step(-1), "/": toField },
  );
  return (
    <ShelfPlays>
      <ListStage
        list={
          <ListPane
            title={phrasesName}
            openId={openId}
            memory={stage}
            scroller={list}
            keepsFocus
            picture={
              !isFinding &&
              !isUrgent && <Shelf className="mb-3 [@media(max-height:40rem)]:hidden" />
            }
            notice={notice === null ? undefined : <PassNoticeInList notice={notice} state={here} />}
            field={
              search.hasField && (
                <WordField
                  ref={field}
                  text={search.text}
                  onChange={search.look}
                  onEnter={() => {
                    const row = isFinding ? list.current?.querySelector("li") : undefined;
                    const page = row?.querySelector<HTMLElement>("a[href]");
                    if (page) page.click();
                    else row?.querySelector("button")?.focus();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") event.currentTarget.blur();
                    if (event.key !== "ArrowDown" || !isFinding) return;
                    event.preventDefault();
                    list.current?.querySelector<HTMLElement>("a[href], button")?.focus();
                  }}
                />
              )
            }
          >
            <div className="px-3.5">{search.status}</div>
            {isFinding ? (
              <div className="px-3.5">{search.results}</div>
            ) : (
              <PlaceRows rows={rows} openId={openId} />
            )}
          </ListPane>
        }
      >
        <StageFrame
          key={title}
          scroller={scroller}
          controls={
            hasVoice && (
              <span className="flex min-h-11 items-center pr-3.5 text-ui-sm text-muted-foreground">
                AI voice
              </span>
            )
          }
        >
          {first === undefined ? (
            <div className="pb-9 wrap-anywhere">
              {back !== undefined && <StageBack to={back} />}
              {head ?? <h2 className="text-ui-title text-balance">{title}</h2>}
              {children}
            </div>
          ) : (
            <FirstResult found={first} place={place} />
          )}
        </StageFrame>
      </ListStage>
    </ShelfPlays>
  );
}

function useScrollOf(name: string) {
  const router = useRouter();
  const { stage } = useRouteContext({ from: "__root__" });
  useLayoutEffect(() => {
    if (router.state.location.state.isWayBack === true) stage.backTo = name;
  }, [name, router, stage]);
  return useStageScroll(name, stage);
}
