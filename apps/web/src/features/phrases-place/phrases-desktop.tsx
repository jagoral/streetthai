import { phrasePlace, phrasePlaces, type PhrasePlace } from "@streetthai/content/phrase-places";
import {
  Link,
  useNavigate,
  useRouteContext,
  useRouter,
  type LinkProps,
} from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { LockIcon } from "../../components/lock-icon.tsx";
import { NavGlyph } from "../../components/nav-items.tsx";
import { useHere, type WayBack } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { ListPane, ListStage, listStageRowClassName } from "../../stage/list-stage.tsx";
import { StageFrame } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageScroll } from "../../stage/stage-scroll.ts";
import { useSavedRows } from "../saved/use-saved.tsx";
import { soundsTitle } from "../sounds/sounds-link.tsx";
import { PassNoticeInList } from "../topics/pass-notice-in-list.tsx";
import { passNotice } from "../topics/pass-notice.ts";
import { Shelf } from "../shelf/shelf.tsx";
import { ShelfPlays } from "../shelf/shelf-play.tsx";
import { StageBack } from "../three-places/stage-back.tsx";
import { useTappedAgain } from "../three-places/tapped-again.ts";
import { where } from "../three-places/where.ts";
import { WordField } from "../words/word-field.tsx";
import { FirstResult } from "./first-result.tsx";
import { hasNothing } from "./find-in-place.ts";
import { phrasesName, practiseName } from "./phrases-words.ts";
import { placeEnd } from "./place-lines.ts";
import { LettersSign, ListenSign, PlacePicture, RowSign } from "./row-pictures.tsx";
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
  const navigate = useNavigate();
  const rows = useRows(place);
  const isFinding = search.found !== undefined;
  const first = isFinding && !hasNothing(search.found) ? search.found : undefined;
  const toField = () => field.current?.querySelector("input")?.focus();
  const step = (by: 1 | -1) => () => {
    const stops = rows.flatMap(({ id, way, opensOnStage }) => (opensOnStage ? [{ id, way }] : []));
    const next = stops[stops.findIndex(({ id }) => id === openId) + by];
    if (next !== undefined) void navigate({ ...next.way, resetScroll: false });
  };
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
              <ul className="flex flex-col gap-0.5">
                {rows.map((row) => (
                  <PaneRow
                    key={row.id}
                    row={row}
                    isOpen={row.id === openId}
                    isTabStop={row.id === openId || !row.opensOnStage || openId === undefined}
                  />
                ))}
              </ul>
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

interface Row {
  readonly id: string;
  readonly way: LinkProps;
  readonly picture: ReactNode;
  readonly title: string;
  readonly end?: string | undefined;
  readonly isLocked?: boolean;
  readonly opensOnStage: boolean;
  readonly opensGroup?: boolean;
}

function useScrollOf(name: string) {
  const router = useRouter();
  const { stage } = useRouteContext({ from: "__root__" });
  useLayoutEffect(() => {
    if (router.state.location.state.isWayBack === true) stage.backTo = name;
  }, [name, router, stage]);
  return useStageScroll(name, stage);
}

function useRows(place: PhrasesPlace): readonly Row[] {
  const { content, saved } = useRouteContext({ from: "__root__" });
  const savedCount = useSavedRows(saved, content.phrases)?.length;
  const { isSettled, lines, library, listAccess } = place;
  const placeRow = (shown: PhrasePlace): Row => {
    const { text, isLocked } = placeEnd(shown, lines, library, listAccess?.hasPaidAccess);
    const isWords = shown.id === "words";
    return {
      id: shown.id,
      way: isWords ? { to: "/phrases/words" } : { to: where.place, params: { id: shown.id } },
      picture: <PlacePicture id={shown.id} />,
      title: shown.title,
      end: text,
      isLocked,
      opensOnStage: !isWords,
      opensGroup: shown.id === "eat" || isWords,
    };
  };
  return [
    {
      id: "learned",
      way: { to: where.lines, search: { show: "learned" } },
      picture: (
        <RowSign>
          <NavGlyph strokeWidth={2.4} className="size-5.5">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </NavGlyph>
        </RowSign>
      ),
      title: "Learned",
      end: isSettled ? `${lines.learned.length}` : undefined,
      opensOnStage: true,
    },
    {
      id: "saved",
      way: { to: where.lines, search: { show: "saved" } },
      picture: (
        <RowSign>
          <NavGlyph className="size-5 fill-current">
            <path d="M7.25 4h9.5A1.75 1.75 0 0 1 18.5 5.75V20L12 15.25 5.5 20V5.75A1.75 1.75 0 0 1 7.25 4Z" />
          </NavGlyph>
        </RowSign>
      ),
      title: "Saved",
      end: savedCount?.toString(),
      opensOnStage: true,
    },
    ...phrasePlaces.filter(({ id }) => id !== "words").map(placeRow),
    placeRow(phrasePlace("words")),
    {
      id: "practise",
      way: { to: where.practise },
      picture: <ListenSign />,
      title: practiseName,
      opensOnStage: true,
    },
    ...(content.hasSoundIntro
      ? [
          {
            id: "sounds",
            way: { to: "/sounds" } as const,
            picture: <LettersSign />,
            title: soundsTitle,
            opensOnStage: false,
          },
        ]
      : []),
  ];
}

interface PaneRowProps {
  row: Row;
  isOpen: boolean;
  isTabStop: boolean;
}

function PaneRow({ row, isOpen, isTabStop }: PaneRowProps) {
  const { way, picture, title, end, isLocked = false, opensGroup = false } = row;
  const here = useHere(phrasesName);
  return (
    <li className={cn("flex flex-col", opensGroup && "pt-2.5")}>
      <Link
        {...way}
        resetScroll={false}
        {...(row.opensOnStage ? {} : { state: here })}
        activeProps={{}}
        aria-current={isOpen ? "true" : undefined}
        aria-label={[title, end, isLocked ? "locked" : undefined]
          .filter((part) => part !== undefined)
          .join(", ")}
        tabIndex={isTabStop ? 0 : -1}
        data-open={isOpen ? "" : undefined}
        className={cn(
          listStageRowClassName,
          "min-h-13 gap-3 py-1 pl-2",
          isOpen && "bg-tab-pill font-medium hover:bg-tab-pill dark:hover:bg-tab-pill",
        )}
      >
        {picture}
        <span className="min-w-0 flex-1">{title}</span>
        {end !== undefined && (
          <span className="text-ui-sm font-normal whitespace-nowrap text-muted-foreground tabular-nums">
            {end}
          </span>
        )}
        {isLocked && <LockIcon className="size-4 shrink-0 text-muted-foreground" />}
      </Link>
    </li>
  );
}
