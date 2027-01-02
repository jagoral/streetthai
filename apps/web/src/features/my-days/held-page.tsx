import { Link, useRouteContext } from "@tanstack/react-router";
import { Fragment, useEffect, useState } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { useHere, useOwnHash, useWayBack } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { talkAt, talksIn, type DiaryTalk } from "../days/day-address.ts";
import { dateAndMonth } from "../days/day-words.ts";
import type { DiaryEntry, TalkHeld } from "../days/diary-entry.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { PlacePage, PlacePart, WayBack } from "../three-places/place-parts.tsx";
import { where } from "../three-places/where.ts";
import { DayPicture } from "./day-picture.tsx";
import { answerClassName, knobClassName, otherPairClassName } from "./days-classes.ts";
import { daysName, toDays } from "./days-words.ts";
import { DiaryRow } from "./diary-row.tsx";
import type { LineInTalk } from "./held-talk.ts";
import { useDaysVoice, useDiary, useMyDays } from "./my-days.ts";
import { SpokenRow } from "./spoken-row.tsx";
import { TalksBefore, useShownTalks } from "./talk-rows.tsx";
import { usePlaysInTurn } from "./use-plays-in-turn.ts";

/** A whole talk on a phone. Without an address it is the newest one. */
export function HeldOnPhone() {
  const held = useHeldTalk();
  const back = useWayBack(toDays);
  if (held === undefined) return <PlacePage>{null}</PlacePage>;
  if (held.shown === undefined) {
    return (
      <PlacePage>
        <WayBack to={toDays} />
        <TalkIsGone held={held} heading="h1" />
      </PlacePage>
    );
  }
  return (
    <main
      key={held.shown.talk}
      className="@container min-h-dvh bg-background pb-[max(32px,env(safe-area-inset-bottom,0px))] text-foreground wrap-anywhere"
    >
      <div className="relative h-55 compact:h-37.5">
        <DayPicture name={held.shown.picture} className="size-full" />
        <Link
          {...back.link}
          aria-label={`Back to ${back.name}`}
          className={cn(
            knobClassName,
            "absolute top-[calc(14px+env(safe-area-inset-top,0px))] left-4",
          )}
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      </div>
      <div className="px-6 pt-4">
        <HeldTalk held={held} heading="h1" />
      </div>
    </main>
  );
}

/** One whole talk, and those beside it. */
export interface HeldNow {
  /** Missing for an address that leads to none. */
  readonly shown: Pick<TalkHeld, "talk" | "name" | "picture"> | undefined;
  /** What the diary knows about it. Missing for one from before this phone. */
  readonly entry: DiaryTalk | undefined;
  readonly entries: readonly DiaryEntry[];
  /** The ids of those that only the account knows. */
  readonly before: readonly string[];
}

/** It is `undefined` until the browser has taken the page over, and while the name of a talk loads. */
export function useHeldTalk(): HeldNow | undefined {
  const entries = useDiary()?.entries;
  const { talksDone } = useMyDays();
  const address = useOwnHash();
  const entry = entries && talkAt(entries, address);
  const known = new Set(entries && talksIn(entries).map(({ talk }) => talk));
  const before =
    entries === undefined ? [] : [...talksDone.talksHeld()].filter((talk) => !known.has(talk));
  const shownBefore = useShownTalks(before);
  if (entries === undefined || shownBefore === undefined) return undefined;
  const shown = entry ?? shownBefore.find(({ talk }) => address === "" || talk === address);
  return { shown, entry, entries, before };
}

export interface HeldTalkProps {
  held: HeldNow;
  heading: "h1" | "h2";
}

/** When it was, every line of it with its sound, the way to hold it again, and the other ones. */
export function HeldTalk({ held, heading: Heading }: HeldTalkProps) {
  const { shown, entry } = held;
  const voice = useDaysVoice();
  const lines = useLinesOfTalk(shown?.talk);
  const plays = usePlaysInTurn(lines?.length ?? 0);
  const here = useHere(daysName);
  return (
    <>
      {entry !== undefined && (
        <p className="text-ui-lead text-muted-foreground">{dateAndMonth(entry.day)}</p>
      )}
      <Heading tabIndex={-1} className={answerClassName}>
        {shown?.name}
      </Heading>
      {entry !== undefined && (
        <p className="pt-1 text-ui-lead text-balance text-muted-foreground">
          {`You and ${withinSentence(entry.to)}${entry.isFromMemory ? ", from memory" : ""}.`}
        </p>
      )}
      {lines !== undefined && lines.length > 0 && (
        <>
          <button
            type="button"
            onClick={plays.toggleAll}
            className={cn(otherPairClassName, "mt-3 mb-2")}
          >
            <PlayGlyph sounds={plays.goesOn} className="size-4.5" />
            {plays.goesOn ? "Stop" : "Hear the whole talk"}
          </button>
          <ol>
            {lines.map(({ id, by, english, spoken, since }, place) => (
              <Fragment key={`${place}-${id}`}>
                {since !== undefined && (
                  <li className="pt-3 pb-1.5 pl-14 text-ui-note text-muted-foreground">{since}</li>
                )}
                <li>
                  <SpokenRow
                    over={by ?? "You"}
                    english={english}
                    line={spoken}
                    voice={voice}
                    side={by === undefined ? "learner" : "other"}
                    plays={plays}
                    place={place}
                  />
                </li>
              </Fragment>
            ))}
          </ol>
        </>
      )}
      {shown !== undefined && (
        <Link
          to={where.talk}
          hash={shown.talk}
          hashScrollIntoView={false}
          state={here}
          className={cn(actionClassName, "mt-6 bg-primary text-primary-foreground")}
        >
          Have this talk again
        </Link>
      )}
      <OtherTalks held={held} />
    </>
  );
}

/** Stands at an address of a talk that nobody held here, above those that are here. */
export function TalkIsGone({ held, heading: Heading }: HeldTalkProps) {
  return (
    <>
      <Heading tabIndex={-1} className="pt-2 pb-4 text-ui-xl text-balance outline-none">
        This talk is not here
      </Heading>
      <OtherTalks held={held} />
    </>
  );
}

function OtherTalks({ held: { shown, entry, entries, before } }: Pick<HeldTalkProps, "held">) {
  const others = talksIn(entries).filter((talk) => talk !== entry);
  return (
    <>
      {others.length > 0 && (
        <PlacePart title="Your other whole talks" className="pt-8">
          <ul>
            {others.map((talk) => (
              <DiaryRow key={talk.id} entry={talk} entries={entries} />
            ))}
          </ul>
        </PlacePart>
      )}
      <TalksBefore talks={before.filter((talk) => talk !== shown?.talk)} className="pt-8" />
    </>
  );
}

function useLinesOfTalk(id: string | undefined): readonly LineInTalk[] | undefined {
  const { content, conversationStore, db } = useRouteContext({ from: "__root__" });
  const { diary, memory } = useMyDays();
  const voice = useLearnerVoice(db);
  const [lines, setLines] = useState<readonly LineInTalk[]>();
  useEffect(() => {
    if (id === undefined) return;
    let isCurrent = true;
    const { country } = conversationStore.read();
    import("./held-talk.ts")
      .then(({ loadHeldTalk }) =>
        loadHeldTalk(content, { memory: memory.read(), today: diary.today(), voice, country }, id),
      )
      .then(
        (loaded) => isCurrent && setLines(loaded),
        () => undefined,
      );
    return () => {
      isCurrent = false;
    };
  }, [content, conversationStore, diary, id, memory, voice]);
  return lines;
}

/** "the landlady", "your neighbour Golf" and "Ploy". */
function withinSentence(name: string): string {
  return /^(The|Your|A) /.test(name) ? `${name.slice(0, 1).toLowerCase()}${name.slice(1)}` : name;
}
