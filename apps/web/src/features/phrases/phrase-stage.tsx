import { OpensSounds, soundsTitle, useSoundsOpener } from "../sounds/sounds-link.tsx";
import { openerIn } from "../../lib/focus-return.ts";
import { Chevron } from "../../components/chevron.tsx";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useHasFailed, useHeard } from "../../audio/use-heard.ts";
import { useRepliesAhead } from "../../audio/use-clips-ahead.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/clip-error.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { SaidAfterSound } from "../../components/said-after-sound.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../../components/ui/popover.tsx";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { useGlide } from "../../lib/glide.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import { StageFrame, StageHeading, headingTop, largestWords } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { useSentenceFit } from "../../stage/use-sentence-fit.ts";
import { ThaiWindow } from "../../stage/thai-window.tsx";
import { saveSlot, StageSaveWithMessage } from "../saved/save-button.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";
import type { PhraseWords } from "../words/phrase-words.ts";
import { AlsoSay, alsoSaySlot, type FullerLink } from "./also-say.tsx";
import { GoodToKnowLine, type NotedPhrase } from "./good-to-know.tsx";
import { WordsLine } from "./words-row.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";
import {
  LineCard,
  cardWordSize,
  previewNote,
  saidLine,
  stageLines,
  useTrade,
} from "./stage-cards.tsx";
import { answerSlot } from "./stage-answer.tsx";
import { StageMore } from "./stage-more.tsx";
import type { MeaningsSetting } from "./meanings-setting.ts";
import { meantWords, useWordMeanings } from "./word-meanings.ts";
import { WordSwitch, useWordSwitch } from "./word-switch.tsx";
import { cn } from "../../lib/utils.ts";
import { inWholeNames } from "../../lib/in-whole-names.ts";
import { asTitle } from "../../lib/as-title.ts";

export interface PhraseStageProps {
  card: NotedPhrase;
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  memory: StageMemory;
  /** Whether the meanings of the words show, for every phrase. */
  meanings: MeaningsSetting;
  /** Plays the learner's line as soon as the stage opens. */
  playAtOnce?: boolean;
  /** Which Reply Variant stands in the large place first, instead of the learner's line. */
  startWithReply?: number | undefined;
  /** Hears whether a clip plays, and how to play or stop it. */
  onPlayback?: ((playback: StagePlayback) => void) | undefined;
  /** Hears that the learner's own line was heard. */
  onMeet?: (() => void) | undefined;
  motion?: RideMotion | undefined;
  /** Always about the phrase, also while a reply stands large. Without it there is no Save. */
  save?: PhraseSave | undefined;
  /** The Fuller Version of the phrase, which a row under the title leads to. */
  fuller?: FullerLink | undefined;
  /** The Word Set that the same row leads to, for a phrase without a Fuller Version. */
  words?: PhraseWords | undefined;
  /** A sentence under the title that tells the Learner what to say in place of the example. */
  hint?: string | undefined;
  /** The row with what the Learner can say to a large reply that asks something back, by what the reply means. */
  answerTo?: ((question: string) => ReactNode) | undefined;
}

export interface StagePlayback {
  readonly playing: boolean;
  readonly toggle: () => void;
  /** Whether the learner wanted to hear their own line and its clip failed. */
  readonly hasFailed?: boolean;
}

/**
 * An open phrase on a desktop: the learner's line large, and what they may say as two cards. A card, or
 * its number key, trades places with the large line and plays. Word meanings explains the large line, and
 * is not there while that line has no Word Meanings; Play, or the card without a clip to play, then
 * takes the focus it had. The row "You can also say" is there with the learner's line only, and loses the
 * focus in the same way. The Cue says when to say the phrase, above the cards or, for a reaction, in their
 * place. Save is there with the learner's line only. The words, the cards and Play keep their places from
 * phrase to phrase. Key it by the phrase.
 */
export function PhraseStage({
  card,
  audio,
  slower,
  voices: chosen,
  memory,
  meanings: setting,
  playAtOnce = false,
  startWithReply,
  onPlayback,
  onMeet,
  motion,
  save,
  fuller,
  words: helpful,
  hint,
  answerTo,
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
  useRepliesAhead(audio, card, chosen);
  const ride = useBallRide({ playback, line: large.line, motion });
  useHeard(playback, reply === undefined ? onMeet : undefined);
  const ownUrl = card.lines[chosen.voice].clip?.url;
  const hasFailed = useHasFailed(reply === undefined ? playback : silent, ownUrl);
  const stage = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const replies = useRef<HTMLDivElement>(null);
  const wordSwitch = useRef<HTMLButtonElement>(null);
  const trade = useTrade(stage);
  const words = useWordSwitch(setting, useGlide(stage, '[data-slot="stage-syllable"]'));
  const meanings = useWordMeanings(large.line);
  const hasMeanings = meanings !== undefined;
  const { playing, toggle } = { playing: playback.status === "playing", toggle: playback.toggle };

  useLayoutEffect(
    () => onPlayback?.({ playing, toggle, hasFailed }),
    [hasFailed, onPlayback, playing, toggle],
  );

  function choose(index: number) {
    const picked = cards[index];
    if (picked === undefined) return;
    const focused = document.activeElement;
    const losesSwitch = meantWords(picked.line).length === 0 && focused === wordSwitch.current;
    const isLeaving = [alsoSaySlot, saveSlot, answerSlot]
      .map((slot) => `[data-slot="${slot}"]`)
      .join();
    if (losesSwitch || focused?.closest(isLeaving)) {
      const hasPlay = url !== undefined && picked.line.clip !== undefined;
      const next = hasPlay
        ? foot.current?.querySelector("button")
        : stage.current?.querySelectorAll<HTMLElement>('[data-trade="card"]')[index];
      next?.focus({ preventScroll: true });
    }
    setIsTipOpen(false);
    trade(index);
    setReply(picked.reply);
    setStartUrl(picked.line.clip?.url);
  }

  useStageKeys({
    w: hasMeanings ? words.onSwitch : undefined,
    W: hasMeanings ? words.onSwitch : undefined,
    " ": url === undefined ? undefined : playback.toggle,
    "1": cards[0] && (() => choose(0)),
    "2": cards[1] && (() => choose(1)),
  });

  const sounds = useSoundsOpener(openerIn("tip", card.id));
  const isWide = window.width >= 1200;
  const isLow = window.height < 780;
  const firstRow = reply === undefined ? card.firstRow : undefined;
  const fit = useSentenceFit(large.line);
  const cardWord = cardWordSize(lines, window, firstRow);
  const tip = (
    <>
      <span className="font-medium text-foreground">Tip </span>
      {inWholeNames(card.tip)}
    </>
  );

  const quietVoices: PhraseVoices = {
    ...chosen,
    onVoiceChange: (voice) => {
      setStartUrl(undefined);
      chosen.onVoiceChange(voice);
    },
    onReplyVoiceChange: (voice) => {
      setStartUrl(undefined);
      chosen.onReplyVoiceChange(voice);
    },
  };
  const place = { memory, isLow };
  const answer = reply === undefined ? undefined : answerTo?.(large.meaning);
  const row = [
    fuller && <AlsoSay fuller={fuller} simple={card.id} {...place} />,
    helpful && <WordsLine words={helpful} phrase={card.id} {...place} />,
    card.goodToKnow && (
      <GoodToKnowLine
        key={card.id}
        note={card.goodToKnow}
        over={replies}
        above={foot}
        isLow={isLow}
      />
    ),
  ].find((one) => one !== undefined);
  const under =
    hint === undefined ? (
      row
    ) : (
      <div className="flex flex-wrap items-baseline gap-x-7">
        <p data-slot="own-hint" className="text-ui-md text-muted-foreground grand:text-ui-lead">
          {hint}
        </p>
        {(!isLow || (isWide && card.goodToKnow !== undefined)) && row}
      </div>
    );

  return (
    <StageFrame
      controls={
        <>
          {hasMeanings && (
            <WordSwitch ref={wordSwitch} isOn={words.isOn} onSwitch={words.onSwitch} />
          )}
          {card.lines[chosen.voice].thai !== "" && (
            <ThaiWindow
              trigger={
                <button type="button" className="stage-button">
                  Show to a local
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
          )}
          {save !== undefined && <StageSaveWithMessage save={save} isAway={reply !== undefined} />}
          <StageMore audio={audio} card={card} voices={quietVoices} />
        </>
      }
      foot={
        <div ref={foot} className="flex h-21 items-center gap-4 grand:h-25">
          <SaidAfterSound
            text={saidLine(large)}
            hasSound={url !== undefined}
            isSounding={playing}
          />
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
              <StageSlower
                slower={isSlower}
                onSlowerChange={
                  slowerThatPlays(slower, { audio, isSounding: playing, play: toggle }).set
                }
              />
              {!isWide && (
                <Popover open={isTipOpen} onOpenChange={setIsTipOpen}>
                  <PopoverTrigger
                    ref={sounds?.ref}
                    className="h-11 shrink-0 rounded-full bg-card px-4.5 text-ui-md font-medium text-card-foreground transition-colors duration-120 hover:bg-muted data-popup-open:bg-secondary"
                  >
                    Tip
                  </PopoverTrigger>
                  <PopoverContent
                    data-stage-keys=""
                    anchor={foot}
                    className="flex min-h-32.5 w-142 flex-col gap-1.5"
                  >
                    <PopoverTitle className="text-ui-sm text-muted-foreground">Tip</PopoverTitle>
                    <p className="text-ui-lead">{inWholeNames(card.tip)}</p>
                    {sounds !== undefined && (
                      <OpensSounds onClick={sounds.onClick} className={soundsClassName}>
                        {soundsTitle}
                        <Chevron direction="forward" className="size-4" />
                      </OpensSounds>
                    )}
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
                <>
                  <p className="text-ui-note leading-[1.3125rem] text-muted-foreground grand:text-ui-lead">
                    {tip}
                  </p>
                  {sounds !== undefined && (
                    <OpensSounds {...sounds} className={soundsClassName}>
                      {soundsTitle}
                      <Chevron direction="forward" className="size-4" />
                    </OpensSounds>
                  )}
                </>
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
        title={asTitle(large.meaning)}
        beside={isLow && answer}
        row={
          under && {
            of: asTitle(card.meaning),
            isShown: reply === undefined,
            content: under,
            isBeside: isLow,
          }
        }
      />
      <div
        ref={stage}
        className={cn("flex min-h-0 flex-1 shrink-0 flex-col gap-5.5", isLow && "max-snug:gap-2.5")}
      >
        <div data-trade="large" className="flex flex-1 origin-top-left flex-col">
          <StageWords
            key={reply ?? "yours"}
            syllables={large.line.syllables}
            thai={large.line.thai}
            {...largestWords(window)}
            firstRow={firstRow}
            fit={fit}
            meanings={words.isOn ? meanings : undefined}
            ride={url === undefined ? undefined : ride}
          />
        </div>
        {card.cue !== undefined && (
          <p className="flex shrink-0 items-baseline gap-3.5 pb-1.5 text-ui-lead snug:pb-6 grand:text-ui-lead-lg">
            <span className="shrink-0 text-ui-sm text-muted-foreground grand:text-ui-md">When</span>
            <span className="min-w-0">{card.cue}</span>
          </p>
        )}
        {!isLow && answer}
        <div
          ref={replies}
          className="flex shrink-0 flex-col gap-2.5 snug:flex-row snug:gap-4 empty:hidden"
        >
          {cards.map((line, index) => (
            <LineCard
              key={index}
              line={line}
              number={index + 1}
              isSaved={save?.isSaved}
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

const silent = { status: "idle" } as const;

export interface StageClipErrorProps {
  playback: Pick<ClipPlayback, "status">;
}

const soundsClassName =
  "mt-1.5 inline-flex min-h-6 w-fit items-center gap-1 rounded-full text-ui-note font-medium whitespace-nowrap text-foreground underline-offset-4 hover:underline grand:text-ui-lead";
