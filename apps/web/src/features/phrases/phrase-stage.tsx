import type { PhraseCard, SpokenLine, Voice } from "@streetthai/content";
import { fitLine, largestFitting, lineSize } from "@streetthai/ui";
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { useVoiced } from "../../components/device-marks.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../../components/ui/popover.tsx";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { Toggle } from "../../components/ui/toggle.tsx";
import { useGlide } from "../../lib/glide.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { KeyHint, StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import {
  StageFrame,
  StageHeading,
  headingTop,
  largestWords,
  stageWidth,
} from "../../stage/stage-frame.tsx";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import { StageWords, WordRow } from "../../stage/stage-words.tsx";
import { ThaiWindow } from "../../stage/thai-window.tsx";
import { SaveMessage, StageSave } from "../saved/save-button.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";
import { VoiceSwitch } from "./voice-switch.tsx";
import { meantWords } from "./word-meanings.ts";

export interface PhraseStageProps {
  card: PhraseCard;
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  /** Keeps whether the meanings of the words show, for every phrase while the app is open. */
  memory: StageMemory;
  /** Plays the learner's line as soon as the stage opens. */
  playAtOnce?: boolean;
  /** Which Reply Variant stands in the large place first, instead of the learner's line. */
  startWithReply?: number | undefined;
  /** Hears whether a clip plays, and how to play or stop it. */
  onPlayback?: ((playback: StagePlayback) => void) | undefined;
  motion?: RideMotion | undefined;
  /** Always about the phrase, also while a reply stands large. Without it there is no Save. */
  save?: PhraseSave | undefined;
}

export interface StagePlayback {
  readonly playing: boolean;
  readonly toggle: () => void;
}

/**
 * An open phrase on a desktop: the learner's line large, and what they may say as two cards. A card, or
 * its number key, trades places with the large line and plays. A reaction has no replies: its Cue stands
 * in their place, and says when to say it. The words, the cards and Play keep their
 * places from phrase to phrase. Key it by the phrase.
 */
export function PhraseStage({
  card,
  audio,
  slower,
  voices: chosen,
  memory,
  playAtOnce = false,
  startWithReply,
  onPlayback,
  motion,
  save,
}: PhraseStageProps) {
  const window = useStageWindow();
  const isSlower = useSlower(slower);
  const [reply, setReply] = useState(startWithReply);
  const lines = stageLines(card, chosen, reply);
  const { large, cards } = lines;
  const [startUrl, setStartUrl] = useState(playAtOnce ? large.line.clip?.url : undefined);
  const [isTipOpen, setIsTipOpen] = useState(false);
  const url = large.line.clip?.url;
  const playback = useClipPlayback({
    audio,
    url,
    autoPlay: url !== undefined && url === startUrl,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback, line: large.line, motion });
  const stage = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const trade = useTrade(stage);
  const [showsMeanings, setShowsMeanings] = useState(memory.wordByWord);
  const glideWords = useGlide(stage, '[data-slot="stage-syllable"]');
  const meanings = useMemo(
    () => meantWords(card.lines[chosen.voice]).map(({ meaning }) => meaning),
    [card, chosen.voice],
  );
  const hasMeanings = meanings.length > 0;
  const { playing, toggle } = { playing: playback.status === "playing", toggle: playback.toggle };

  useLayoutEffect(() => onPlayback?.({ playing, toggle }), [onPlayback, playing, toggle]);

  function choose(index: number) {
    const picked = cards[index];
    if (picked === undefined) return;
    setIsTipOpen(false);
    trade(index);
    setReply(picked.reply);
    setStartUrl(picked.line.clip?.url);
  }

  function switchMeanings() {
    glideWords();
    memory.wordByWord = !showsMeanings;
    setShowsMeanings(!showsMeanings);
  }

  useStageKeys({
    w: hasMeanings ? switchMeanings : undefined,
    W: hasMeanings ? switchMeanings : undefined,
    " ": url === undefined ? undefined : playback.toggle,
    "1": cards[0] && (() => choose(0)),
    "2": cards[1] && (() => choose(1)),
  });

  const isWide = window.width >= 1200;
  const firstRow = reply === undefined ? card.firstRow : undefined;
  const cardWord = cardWordSize(lines, window, firstRow);
  const tip = (
    <>
      <span className="font-medium text-foreground">Tip </span>
      {card.tip}
    </>
  );

  return (
    <StageFrame
      controls={
        <>
          {save !== undefined && (
            <div className="mr-2 flex">
              <StageSave save={save} />
            </div>
          )}
          {hasMeanings && (
            <Toggle
              data-option=""
              aria-keyshortcuts="w"
              title="W"
              pressed={showsMeanings}
              onPressedChange={switchMeanings}
              onMouseDown={keepFocus}
              className="h-11 shrink-0 rounded-full bg-card px-4.5 text-ui-md font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 aria-pressed:bg-secondary aria-pressed:hover:bg-secondary motion-reduce:active:scale-100"
            >
              Word by word
            </Toggle>
          )}
          <ThaiWindow
            trigger={
              <button
                type="button"
                className="h-11 shrink-0 rounded-full bg-card px-4.5 text-ui-md font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100"
              >
                Show to Local
              </button>
            }
            onOpen={() => {
              setStartUrl(undefined);
              setReply(undefined);
            }}
            label="In Thai"
            thai={card.lines[chosen.voice].thai}
            nameLabel="What it says"
            name={card.meaning}
            playback={card.lines[chosen.voice].clip && playback}
            note={previewNote(card.lines[chosen.voice])}
          />
          <VoiceSwitch
            of={reply === undefined ? "learner" : "local"}
            voice={reply === undefined ? chosen.voice : chosen.replyVoice}
            onChange={(voice) => {
              setStartUrl(undefined);
              (reply === undefined ? chosen.onVoiceChange : chosen.onReplyVoiceChange)(voice);
            }}
          />
        </>
      }
      foot={
        <div ref={foot} className="flex h-21 items-center gap-4 grand:h-25">
          <div className="flex flex-1 basis-0">
            <StagePlayer
              play={
                url !== undefined && (
                  <PlayButton
                    playback={playback}
                    label={`Play: ${large.meaning}`}
                    ride={ride}
                    size="stage"
                  />
                )
              }
            >
              <StageSlower slower={isSlower} onSlowerChange={slower.set} />
              {!isWide && (
                <Popover open={isTipOpen} onOpenChange={setIsTipOpen}>
                  <PopoverTrigger className="h-11 shrink-0 rounded-full bg-card px-4.5 text-ui-md font-medium text-card-foreground transition-colors duration-120 hover:bg-muted data-popup-open:bg-secondary">
                    Tip
                  </PopoverTrigger>
                  <PopoverContent
                    data-stage-keys=""
                    anchor={foot}
                    className="flex min-h-32.5 w-142 flex-col gap-1.5"
                  >
                    <PopoverTitle className="text-ui-sm text-muted-foreground">Tip</PopoverTitle>
                    <p className="text-ui-lead">{card.tip}</p>
                  </PopoverContent>
                </Popover>
              )}
              {!isWide && <ClipError playback={playback} className="max-w-60 text-left" />}
            </StagePlayer>
          </div>
          {isWide && (
            <div className="flex-1 basis-0 px-5.5">
              {playback.status === "failed" ? (
                <StageClipError playback={playback} />
              ) : (
                <p className="text-ui-note leading-[1.3125rem] text-muted-foreground grand:text-ui-lead">
                  {tip}
                </p>
              )}
            </div>
          )}
        </div>
      }
    >
      <div style={{ height: `${headingTop(window) / 16}rem` }} className="shrink-0" />
      <StageHeading
        label={large.who}
        note={previewNote(large.line)}
        title={large.meaning}
        message={
          save && (
            <SaveMessage
              save={save}
              className="ml-auto w-103.75 min-w-max snug:w-118.25 grand:w-117.25"
            />
          )
        }
      />
      <div ref={stage} className="flex min-h-0 flex-1 shrink-0 flex-col gap-5.5">
        <div data-trade="large" className="flex flex-1 origin-top-left flex-col">
          <StageWords
            key={reply ?? "yours"}
            syllables={large.line.syllables}
            thai={large.line.thai}
            {...largestWords(window)}
            firstRow={firstRow}
            meanings={showsMeanings && hasMeanings && reply === undefined ? meanings : undefined}
            ride={url === undefined ? undefined : ride}
          />
        </div>
        {card.cue !== undefined && (
          <p className="flex shrink-0 items-baseline gap-3.5 pb-1.5 text-ui-lead snug:pb-6 grand:text-ui-lead-lg">
            <span className="shrink-0 text-ui-sm text-muted-foreground grand:text-ui-md">When</span>
            <span className="min-w-0">{card.cue}</span>
          </p>
        )}
        <div className="flex shrink-0 flex-col gap-2.5 snug:flex-row snug:gap-4 empty:hidden">
          {cards.map((line, index) => (
            <LineCard
              key={index}
              line={line}
              number={index + 1}
              word={cardWord && cardWord * window.scale}
              onChoose={() => choose(index)}
            />
          ))}
        </div>
      </div>
    </StageFrame>
  );
}

/** Says beside the tip's place that a clip failed. */
export function StageClipError({ playback }: StageClipErrorProps) {
  if (playback.status !== "failed") return null;
  return (
    <div className="flex items-start gap-3 text-ui-md">
      <WarningIcon className="size-5.5 shrink-0" />
      <ClipError playback={playback} className="text-left text-ui-md text-pretty text-foreground" />
    </div>
  );
}

export interface StageClipErrorProps {
  playback: ClipPlayback;
}

interface StageLine {
  readonly who: "You say" | "They may say";
  readonly meaning: string;
  readonly line: ThaiLine;
  readonly voice: Voice;
  /** The index of the Reply Variant, or `undefined` for the learner's line. */
  readonly reply: number | undefined;
}

interface ThaiLine extends SpokenLine {
  readonly thai: string;
}

interface StageLines {
  readonly large: StageLine;
  readonly cards: readonly StageLine[];
}

function stageLines(
  card: PhraseCard,
  { voice, replyVoice }: PhraseVoices,
  chosen: number | undefined,
): StageLines {
  const yours: StageLine = {
    who: "You say",
    meaning: card.meaning,
    line: card.lines[voice],
    voice,
    reply: undefined,
  };
  const replies = card.replyVariants.slice(0, 2).map(({ meaning, lines }, reply): StageLine => ({
    who: "They may say",
    meaning,
    line: lines[replyVoice],
    voice: replyVoice,
    reply,
  }));
  return {
    large: replies.find(({ reply }) => reply === chosen) ?? yours,
    cards: replies.map((line) => (line.reply === chosen ? yours : line)),
  };
}

/**
 * The one word size of both cards, set by the longer line, or `undefined` when they show their meaning
 * only: beside a large line in two rows, in a low window, or when a line does not fit.
 */
function cardWordSize(
  { large, cards }: StageLines,
  window: StageWindow,
  firstRow: number | undefined,
): number | undefined {
  const width = stageWidth(window);
  const { rows } = fitLine({
    syllables: large.line.syllables,
    width,
    room: Number.POSITIVE_INFINITY,
    ...largestWords(window),
    firstRow,
  });
  if (rows.length > 1 || window.height < 640) return undefined;
  const isWide = window.width >= 1200;
  const inside = (isWide ? (width - 16) / 2 : width) - 44;
  const largest = window.width >= 1800 ? 30 : isWide ? 24 : 20;
  const sizes = cards.map(({ line }) => largestFitting(line.syllables, inside, largest, 15));
  return sizes.reduce(
    (least, size) =>
      least === undefined || size === undefined ? undefined : Math.min(least, size),
    largest,
  );
}

function previewNote({ clip }: SpokenLine): string | undefined {
  return clip?.source === "preview" ? "Preview Audio" : undefined;
}

interface LineCardProps {
  line: StageLine;
  number: number;
  /** The word size in px, or `undefined` for a low card with the meaning only. */
  word: number | undefined;
  onChoose: () => void;
}

function LineCard({ line: { who, meaning, line, reply }, number, word, onChoose }: LineCardProps) {
  const voiced = useVoiced();
  const isStrip = word === undefined;
  return (
    <button
      type="button"
      data-trade="card"
      data-option=""
      data-practice=""
      aria-label={`${who}: ${meaning}`}
      aria-keyshortcuts={String(number)}
      onMouseDown={keepFocus}
      onClick={onChoose}
      className={
        isStrip
          ? "flex min-h-15 flex-1 origin-top-left items-center gap-3 rounded-3xl bg-card px-5.5 py-2.5 text-left text-card-foreground transition-colors duration-120 ease-settle hover:bg-muted/70 snug:min-h-19 snug:basis-0"
          : "flex h-26.25 origin-top-left flex-col rounded-3xl bg-card px-5.5 pt-2.5 pb-1 text-left text-card-foreground transition-colors duration-120 ease-settle hover:bg-muted/70 snug:h-40.75 snug:flex-1 snug:basis-0 snug:rounded-[1.625rem] snug:pt-4 snug:pb-3.5 grand:h-45.5"
      }
    >
      <span
        className={
          isStrip
            ? "flex flex-1 items-baseline gap-3 snug:flex-col snug:gap-px"
            : "flex min-h-6.5 w-full items-center gap-3 snug:min-h-6 snug:justify-between"
        }
      >
        <span className="shrink-0 text-ui-sm whitespace-nowrap text-muted-foreground grand:text-ui-md">
          {who}
        </span>
        <span
          className={
            isStrip
              ? "text-ui-lead font-medium grand:text-[1.25rem]"
              : "flex-1 text-ui-md font-medium snug:hidden"
          }
        >
          {meaning}
        </span>
        {!isStrip && <KeyHint>{String(number)}</KeyHint>}
      </span>
      {isStrip ? (
        <KeyHint>{String(number)}</KeyHint>
      ) : (
        <>
          <span className="mt-0.5 mb-1.5 hidden min-h-6 text-ui-lead font-medium snug:block grand:text-[1.25rem]">
            {meaning}
          </span>
          <span
            {...(reply === undefined ? voiced : { "data-speaker": "local" })}
            aria-hidden="true"
            className="block"
          >
            <WordRow syllables={line.syllables} size={lineSize(word)} />
          </span>
        </>
      )}
    </button>
  );
}

/** Lets a card and the large line trade places: each flies in from where the other stood. */
function useTrade(stage: RefObject<HTMLElement | null>): (index: number) => void {
  const from = useRef<TradeStart | undefined>(undefined);

  useLayoutEffect(() => {
    const start = from.current;
    from.current = undefined;
    if (start === undefined) return;
    const { large, card } = tradingParts(stage.current, start.index);
    flyFrom(large, start.card);
    flyFrom(card, start.large);
  });

  return (index) => {
    const { large, card } = tradingParts(stage.current, index);
    if (large === undefined || card === undefined || prefersReducedMotion()) return;
    from.current = {
      index,
      large: large.getBoundingClientRect(),
      card: card.getBoundingClientRect(),
    };
  };
}

interface TradeStart {
  readonly index: number;
  readonly large: DOMRect;
  readonly card: DOMRect;
}

interface TradingParts {
  readonly large: Element | undefined;
  readonly card: Element | undefined;
}

function tradingParts(stage: HTMLElement | null, index: number): TradingParts {
  return {
    large: stage?.querySelector('[data-trade="large"]') ?? undefined,
    card: stage?.querySelectorAll('[data-trade="card"]')[index],
  };
}

function flyFrom(element: Element | undefined, start: DOMRect): void {
  if (element === undefined) return;
  const { left, top, width } = element.getBoundingClientRect();
  const scale = Math.min(1.5, start.width / width);
  element.animate(
    {
      transform: [
        `translate(${start.left - left}px, ${start.top - top}px) scale(${scale})`,
        "none",
      ],
      opacity: [0.4, 1],
    },
    { duration: 250, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
  );
}
