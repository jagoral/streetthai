import type { ContentCatalog, PhraseSummary, Voice } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { useHeard } from "../../audio/use-heard.ts";
import type { Clock } from "../../billing/clock.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { toneText, wordsOfLine } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import { useCardPlayback } from "../phrases/use-card-playback.ts";
import { usePhraseCards, type PhraseCards } from "../phrases/use-phrase-cards.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { LineStrokes } from "../topics/line-strokes.tsx";
import type { MetDaysStore } from "../old-lines/met-days.ts";
import { offerFrom, oldLinesADay } from "../old-lines/offer.ts";
import { oldLines } from "../old-lines/old-lines.ts";
import type { PlaceStore } from "../topics/places.ts";

export interface OldPhrasesSource {
  content: ContentCatalog;
  places: PlaceStore;
  metDays: MetDaysStore;
  audio: AudioPlayer;
  clock: Pick<Clock, "sleep">;
}

export interface OldPhrasesProps extends OldPhrasesSource {
  look: "phone" | "stage";
  voice: Voice;
  hasPaidAccess: boolean | undefined;
  isWaiting: boolean;
  /** The phrase that Home stands at. Once all old ones were heard, they go with the next one. */
  next: string | undefined;
  playbackRate?: number;
  /** What stands here on a day without old phrases. */
  children?: ReactNode;
}

/**
 * Up to three phrases from an earlier day on Home. The Learner says each one in Thai from its meaning, and then
 * plays it to hear whether it was right. Its Sound Spelling shows only then. A phrase that was heard here counts
 * as met today, but the Learner's place in the Topics stays. Once all were heard, they are gone for the day.
 * Where fewer than three fit, a count says so, and One more brings the next one in the place of those that were heard.
 */
export function OldPhrases(props: OldPhrasesProps) {
  const isReady = useHydrated() && !props.isWaiting;
  return isReady ? <ChosenPhrases {...props} /> : props.children;
}

function ChosenPhrases({
  look,
  content,
  places,
  metDays,
  audio,
  clock,
  voice,
  hasPaidAccess,
  next,
  playbackRate = 1,
  children,
}: OldPhrasesProps) {
  const [{ offer, chosen, areFromYesterday }] = useState(() => {
    const { due } = oldLines({
      content,
      metDays,
      places: places.read(),
      hasPaidAccess: hasPaidAccess === true,
      except: next === undefined ? [] : [next],
    });
    const old = due.filter(({ kind }) => kind === "phrase");
    const today = offerFrom(old, metDays.offer(), metDays.today());
    const lines = today.lines.flatMap((id) => old.find((line) => line.id === id) ?? []);
    return {
      offer: today,
      chosen: lines.flatMap(({ id }) => content.phrases.find((phrase) => phrase.id === id) ?? []),
      areFromYesterday: lines.every(({ lastMet }) => lastMet === "yesterday"),
    };
  });
  const [room, setRoom] = useState(() => roomFor(look));
  const [isTight, setTight] = useState(false);
  const [passed, setPassed] = useState<ReadonlySet<string>>(new Set());
  const today = chosen.filter(({ access }) => hasPaidAccess === true || access === "free");
  const left = today.filter(({ id }) => !passed.has(id));
  const phrases = left.slice(0, room);
  const section = useRef<HTMLElement>(null);
  const shown = phrases.length;
  useLayoutEffect(() => {
    if (shown === 0 || !isTooTall(section.current, look)) return;
    if (look === "stage") setRoom(0);
    else if (shown === 1 && !isTight) setTight(true);
    else setRoom(shown - 1);
  }, [isTight, look, passed, shown]);
  const [heard, setHeard] = useState<ReadonlySet<string>>(new Set());
  const [at, setAt] = useState(next);
  const [isGone, setGone] = useState(false);
  const cards = usePhraseCards(
    content,
    phrases.map(({ id }) => id),
    clock,
  );
  useEffect(() => {
    if (shown > 0) metDays.keepOffer(offer);
  }, [metDays, offer, shown]);
  const rows = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (passed.size > 0) rows.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [passed]);
  const press = (index: number) =>
    index < phrases.length && !isGone
      ? () => rows.current?.querySelectorAll<HTMLButtonElement>("li > button")[index]?.click()
      : undefined;
  useStageKeys(look === "stage" ? { 1: press(0), 2: press(1), 3: press(2) } : {});

  if (at !== next) {
    setAt(next);
    if (today.every(({ id }) => heard.has(id))) setGone(true);
  }
  if (phrases.length === 0 || isGone) return children;

  const isOne = phrases.length === 1;
  const hasMore = left.length > phrases.length && phrases.some(({ id }) => heard.has(id));
  const earlier = isOne ? "From an earlier day" : "From earlier days";
  return (
    <section
      ref={section}
      aria-labelledby="old-phrases"
      data-slot="old-phrases"
      data-tight={isTight}
      className={cn("shrink-0", look === "phone" ? "pb-3 tall:pb-5" : "pb-6 tall:pb-9")}
    >
      <div
        className={cn(look === "stage" ? "flex flex-wrap items-baseline gap-x-4 pb-3" : "relative")}
      >
        <h3
          id="old-phrases"
          className={cn(
            "font-medium",
            look === "phone" ? "text-ui-md" : "text-ui-md grand:text-ui-lead",
          )}
        >
          {areFromYesterday ? "From yesterday" : earlier}
        </h3>
        <p
          className={cn(
            "text-muted-foreground",
            look === "phone" ? "text-ui-sm" : "text-ui-md grand:text-ui-lead",
          )}
        >
          {isOne
            ? "Say it aloud in Thai, then press Play."
            : "Say each one aloud in Thai, then press Play."}
        </p>
        {!hasMore && today.length > shown && (
          <p className="absolute top-0 right-0 text-ui-sm text-muted-foreground tabular-nums">
            {`${passed.size + shown} of ${today.length}`}
          </p>
        )}
        {hasMore && (
          <button
            type="button"
            data-practice=""
            onClick={() => {
              setPassed(
                new Set([...passed, ...phrases.map(({ id }) => id).filter((id) => heard.has(id))]),
              );
            }}
            className="absolute -top-2.5 -right-3 flex min-h-11 touch-control items-center gap-1 rounded-full px-3 text-ui-md font-medium active:bg-muted motion-safe:animate-in motion-safe:duration-180 motion-safe:ease-settle motion-safe:fade-in-0"
          >
            One more
            <Chevron direction="forward" className="size-4.5" />
          </button>
        )}
      </div>
      <ul
        ref={rows}
        className={cn(
          look === "phone" ? "divide-y divide-border pt-1" : "grid grid-cols-3 gap-3 grand:gap-4",
        )}
      >
        {phrases.map((phrase, index) => (
          <OldPhrase
            key={phrase.id}
            look={look}
            phrase={phrase}
            voice={voice}
            audio={audio}
            cards={cards}
            playbackRate={playbackRate}
            keyName={String(index + 1)}
            onHeard={() => {
              metDays.repeat(phrase.id);
              setHeard((before) => new Set([...before, phrase.id]));
            }}
          />
        ))}
      </ul>
    </section>
  );
}

interface OldPhraseProps {
  look: OldPhrasesProps["look"];
  phrase: PhraseSummary;
  voice: Voice;
  audio: AudioPlayer;
  cards: PhraseCards;
  playbackRate: number;
  keyName: string;
  onHeard: () => void;
}

function OldPhrase({
  look,
  phrase: { id, meaning },
  voice,
  audio,
  cards,
  playbackRate,
  keyName,
  onHeard,
}: OldPhraseProps) {
  const line = cards.cardOf(id)?.lines[voice];
  const clip = useClipPlayback({ audio, url: line?.clip?.url, playbackRate });
  const playback = useCardPlayback({ playback: clip, id, isMissing: line === undefined, cards });
  const [isShown, setShown] = useState(false);
  useHeard(clip, onHeard);
  const isPlaying = playback.status === "playing";
  if (isPlaying && !isShown) setShown(true);
  const onStage = look === "stage";
  const strokes = line?.syllables ?? [];

  return (
    <li
      className={cn("flex min-w-0 flex-col", onStage && "rounded-3xl bg-card text-card-foreground")}
    >
      <button
        type="button"
        data-practice=""
        aria-label={`Play again: ${asTitle(meaning)}`}
        aria-pressed={isPlaying}
        aria-keyshortcuts={onStage ? keyName : undefined}
        onMouseDown={onStage ? keepFocus : undefined}
        onClick={playback.toggle}
        className={cn(
          "flex w-full flex-1 items-center gap-3 text-left touch-control transition-colors duration-120 ease-settle",
          onStage
            ? "min-h-19 rounded-3xl py-2.5 pr-4 pl-5 hover:bg-muted active:bg-muted"
            : "min-h-13 rounded-xl py-1 active:bg-muted",
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-ui-md wrap-anywhere">{asTitle(meaning)}</span>
          {isShown && line !== undefined ? (
            <span
              aria-hidden="true"
              data-slot="old-phrase-sound"
              className="flex flex-wrap gap-x-[0.4em] font-sound text-ui-md font-medium motion-safe:animate-in motion-safe:duration-180 motion-safe:ease-settle motion-safe:fade-in-0"
            >
              {wordsOfLine(line.syllables).map((word, index) => (
                <span key={index} className="min-w-0">
                  {word.map(({ soundSpelling, tone }, place) => (
                    <span key={place} className={toneText[tone]}>
                      {place > 0 && <span className="text-muted-foreground">-</span>}
                      {soundSpelling}
                    </span>
                  ))}
                </span>
              ))}
            </span>
          ) : (
            onStage && (
              <span aria-hidden="true" className="text-ui-md">
                &nbsp;
              </span>
            )
          )}
        </span>
        <span aria-hidden="true" className="w-22 shrink-0">
          {strokes.length > 0 && <LineStrokes strokes={strokes} look={rowLook} />}
        </span>
        <PlayGlyph sounds={isPlaying} className="size-5 shrink-0" />
        {onStage && <KeyHint>{keyName}</KeyHint>}
      </button>
      <ClipError playback={playback} className={cn("pb-2 text-left", onStage && "px-5")} />
    </li>
  );
}

const rowLook = { length: 26, gap: 4, line: 5, high: 16 };

/** Whether the page has to scroll, so that its buttons would stand under the tab bar or out of sight. */
function isTooTall(section: HTMLElement | null, look: OldPhrasesProps["look"]): boolean {
  if (look === "phone") return document.documentElement.scrollHeight > window.innerHeight;
  const page = section?.closest("main");
  return page != null && page.scrollHeight > page.clientHeight;
}

/** A phone that is not tall shows fewer, and a very low one none: Home has to stay calm. */
function roomFor(look: OldPhrasesProps["look"]): number {
  if (look === "stage") return window.innerHeight < 680 ? 0 : oldLinesADay;
  if (window.innerHeight < 620) return 0;
  if (window.innerHeight < 720) return 1;
  return window.innerHeight < 780 ? 2 : oldLinesADay;
}
