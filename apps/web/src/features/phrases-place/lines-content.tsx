import { phrasePlaces } from "@streetthai/content/phrase-places";
import { Link, useRouteContext } from "@tanstack/react-router";
import { useState } from "react";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { actionClassName } from "../../components/action-class.ts";
import { useHere } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { rowGate } from "../lines/line-gate.ts";
import { useRowLines } from "../lines/use-row-lines.ts";
import { EmptyBookmark } from "../saved/empty-bookmark.tsx";
import { useSavedRows, useSavedView } from "../saved/use-saved.tsx";
import { PlacePart } from "../three-places/place-parts.tsx";
import { LineChips } from "./line-chips.tsx";
import { LineList } from "./line-list.tsx";
import type { LineShow } from "./line-show.parse.ts";
import { yourLines } from "./phrases-words.ts";
import { byPlace } from "./place-lines.ts";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface LinesContentProps {
  show: LineShow;
  place: PhrasesPlace;
  /** Whether the three chips stand over the lines. A laptop has them in its list. */
  hasChips: boolean;
}

/** The lines that are the Learner's own, one set of them at a time. */
export function LinesContent({ show, place, hasChips }: LinesContentProps) {
  const { content, saved } = useRouteContext({ from: "__root__" });
  const rows = useSavedRows(saved, content.phrases);
  const Shown = { lately: LatelyLines, saved: SavedLines, learned: LearnedLines }[show];
  return (
    <>
      {hasChips && (
        <LineChips
          shown={show}
          savedCount={rows?.length}
          learnedCount={place.isSettled ? place.lines.learned.length : undefined}
        />
      )}
      {place.isSettled && <Shown place={place} />}
    </>
  );
}

interface ShownLinesProps {
  place: PhrasesPlace;
}

function LatelyLines({ place }: ShownLinesProps) {
  const ids = place.lines.lately.slice(0, mostLately);
  if (ids.length === 0) {
    return (
      <Note>{"The lines that you said, played or showed in the last two weeks come here."}</Note>
    );
  }
  return <LineList ids={ids} place={place} from={yourLines} />;
}

function SavedLines({ place }: ShownLinesProps) {
  const { billingApi, content, saved } = useRouteContext({ from: "__root__" });
  const rows = useSavedRows(saved, content.phrases);
  const { hasFailed } = useSavedView(saved);
  const isSignedIn = useLearnerSession(billingApi.session) !== null;
  const here = useHere(yourLines);
  if (hasFailed) return <Note>{"This browser does not let the app read what you saved."}</Note>;
  if (rows === undefined) return null;
  if (rows.length === 0) return <NothingSaved />;
  const where = saved.place();
  return (
    <>
      <LineList ids={rows.map(({ id }) => id)} place={place} from={yourLines} list="saved" />
      <p className="pt-7 text-ui-note text-balance text-muted-foreground">
        <span className="lg:hidden">{keptWhere[where]("on this phone")}</span>
        <span className="max-lg:hidden">{keptWhere[where]("in this browser")}</span>
      </p>
      {!isSignedIn && (
        <Link
          to="/settings"
          state={here}
          className={cn(
            actionClassName,
            "mt-2.5 min-h-12 bg-card text-card-foreground inset-ring inset-ring-input lg:w-fit lg:px-8",
          )}
        >
          Sign in
        </Link>
      )}
    </>
  );
}

function LearnedLines({ place }: ShownLinesProps) {
  const { lines, library, phrases, access } = place;
  const parts = byPlace(lines.learned, phrasePlaces, library.placeOf);
  const isOpen = (id: string) => {
    const phrase = phrases.get(id);
    return phrase === undefined || rowGate(phrase, access, lines) === "open";
  };
  const ids = parts.flatMap((part) => part.ids).filter(isOpen);
  const all = useHearAll(ids);
  if (lines.learned.length === 0) {
    return (
      <Note>
        {"A line comes here when you have said it from memory in your talks on two days."}
      </Note>
    );
  }
  return (
    <>
      <Note>
        {
          "You said these from memory in your talks on two days or more, or you learned them in your Topics. The app can’t hear you, so you are the judge."
        }
      </Note>
      <button
        type="button"
        data-practice=""
        aria-pressed={all.isOn}
        onClick={all.toggle}
        className="mt-3 flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-ui-note font-medium text-card-foreground inset-ring inset-ring-input touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
      >
        {all.isOn ? "Stop" : "Hear them all"}
      </button>
      {parts.map(({ title, ids: inPlace }) => (
        <PlacePart key={title ?? "none"} title={title ?? "More"}>
          <LineList ids={inPlace} place={place} from={yourLines} inTurn={all.inTurn} />
        </PlacePart>
      ))}
    </>
  );
}

interface HearAll {
  readonly isOn: boolean;
  readonly toggle: () => void;
  readonly inTurn: { readonly id: string; readonly playback: ClipPlayback } | undefined;
}

/** Plays the lines one after another. A tap on any other Play ends it, because only one clip sounds at a time. */
function useHearAll(ids: readonly string[]): HearAll {
  const { audio } = useRouteContext({ from: "__root__" });
  const { lineOf } = useRowLines(ids);
  const [at, setAt] = useState<number>();
  const playable = ids.filter((id) => lineOf(id)?.heard?.clip !== undefined);
  const id = at === undefined ? undefined : playable[at];
  const next = () => setAt((last) => (last === undefined ? undefined : last + 1));
  const playback = useClipPlayback({
    audio,
    url: id === undefined ? undefined : lineOf(id)?.heard?.clip?.url,
    autoPlay: id !== undefined,
    turn: at ?? 0,
    onEnd: next,
    onBroken: (reason) => {
      if (reason === "failed") next();
      else setAt(undefined);
    },
  });
  return {
    isOn: id !== undefined,
    toggle: () => setAt(id === undefined ? 0 : undefined),
    inTurn:
      id === undefined
        ? undefined
        : { id, playback: { ...playback, toggle: () => setAt(undefined) } },
  };
}

function NothingSaved() {
  return (
    <div className="pt-[min(10rem,20dvh)]">
      <EmptyBookmark />
      <p className="pt-5 text-ui-xl text-balance">Nothing saved yet</p>
      <p className="pt-1 text-ui-lead text-balance text-muted-foreground">
        Press “Save” on a phrase to keep it here. It works without a signal.
      </p>
    </div>
  );
}

interface NoteProps {
  children: string;
}

function Note({ children }: NoteProps) {
  return <p className="pt-3 text-ui-note text-pretty text-muted-foreground">{children}</p>;
}

/** Where the saved lines live. `here` is what the device is called. */
const keptWhere = {
  onDevice: (here: string) => `Saved ${here}. When you sign in, they are in your account too.`,
  inAccount: () => "Saved here and in your account.",
  ofLastAccount: (here: string) => `Saved ${here}, from the account that was signed in here last.`,
} as const;

/** More would be a list to look through, and not the newest ones. */
const mostLately = 20;
