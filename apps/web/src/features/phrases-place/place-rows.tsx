import { phrasePlace, phrasePlaces, type PhrasePlace } from "@streetthai/content/phrase-places";
import { Link, useNavigate, useRouteContext, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { LockIcon } from "../../components/lock-icon.tsx";
import { NavGlyph } from "../../components/nav-items.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { listStageRowClassName } from "../../stage/list-stage.tsx";
import { useSavedRows } from "../saved/use-saved.tsx";
import { soundsTitle } from "../sounds/sounds-link.tsx";
import { where } from "../three-places/where.ts";
import { phrasesName, practiseName } from "./phrases-words.ts";
import { placeEnd } from "./place-lines.ts";
import { LettersSign, ListenSign, PlacePicture, RowSign } from "./row-pictures.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface PlaceRow {
  readonly id: string;
  readonly way: LinkProps;
  readonly picture: ReactNode;
  readonly title: string;
  readonly end?: string | undefined;
  readonly isLocked?: boolean;
  readonly opensOnStage: boolean;
  readonly opensGroup?: boolean;
}

/** Goes to the row before or after the open one, past those that open a page of their own. */
export function usePlaceSteps(rows: readonly PlaceRow[], openId: string | undefined) {
  const navigate = useNavigate();
  return (by: 1 | -1) => () => {
    const stops = rows.flatMap(({ id, way, opensOnStage }) => (opensOnStage ? [{ id, way }] : []));
    const next = stops[stops.findIndex(({ id }) => id === openId) + by];
    if (next !== undefined) void navigate({ ...next.way, resetScroll: false });
  };
}

export interface PlaceRowsProps {
  readonly rows: readonly PlaceRow[];
  readonly openId: string | undefined;
  /** Keeps every row still, as while a payment runs. */
  readonly waiting?: boolean;
}

export function PlaceRows({ rows, openId, waiting = false }: PlaceRowsProps) {
  return (
    <ul className="flex flex-col gap-0.5">
      {rows.map((row) => (
        <PaneRow
          key={row.id}
          row={row}
          isOpen={row.id === openId}
          isTabStop={row.id === openId || !row.opensOnStage || openId === undefined}
          waiting={waiting}
        />
      ))}
    </ul>
  );
}

/** The rows of Phrases on a laptop: the own lines, the places and the rest. */
export function usePlaceRows(place: PhrasesPlace): readonly PlaceRow[] {
  const { content, saved } = useRouteContext({ from: "__root__" });
  const savedCount = useSavedRows(saved, content.phrases)?.length;
  const { isSettled, lines, library, listAccess } = place;
  const placeRow = (shown: PhrasePlace): PlaceRow => {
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
  row: PlaceRow;
  isOpen: boolean;
  isTabStop: boolean;
  waiting: boolean;
}

function PaneRow({ row, isOpen, isTabStop, waiting }: PaneRowProps) {
  const { way, picture, title, end, isLocked = false, opensGroup = false } = row;
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const opener = useOpener(focusReturn, openerIn("places", row.id));
  const here = useHere(phrasesName);
  return (
    <li className={cn("flex flex-col", opensGroup && "pt-2.5")}>
      <Link
        {...way}
        resetScroll={false}
        {...(row.opensOnStage ? {} : { state: here, ...opener })}
        {...(waiting && { "aria-disabled": true, onClick: (event) => event.preventDefault() })}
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
