import {
  lineWords,
  type ContentCatalog,
  type LineWord,
  type VerbUse,
  type Voice,
  type WholeWordSet,
} from "@streetthai/content";
import { useEffect, useId, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { useVoiced } from "../../components/device-marks.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { toneText } from "../../components/tone-syllables.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { ignoreHeldKey, keepFocus } from "../../stage/stage-keys.ts";
import { meaningOf } from "../phrases/word-meanings.ts";
import { useSaidSyllable } from "./use-said-syllable.ts";
import { hasVerbUses, keepWordWhole, rowLabel } from "./set-words.ts";

/** The lines of each verb or hobby of a set, by the id of its word. */
export type UsesOfVerbs = ReadonlyMap<string, readonly VerbUse[]>;

/** The uses of the verbs of a set once they are here, or none when they did not load. */
export function useVerbUses(
  { getVerbUses }: Pick<ContentCatalog, "getVerbUses">,
  { id, words }: Pick<WholeWordSet, "id" | "words">,
): UsesOfVerbs | undefined {
  const [loaded, setLoaded] = useState<LoadedUses>();
  useEffect(() => {
    if (!hasVerbUses(id)) return;
    let isCurrent = true;
    Promise.all(words.map(async (word) => [word.id, await getVerbUses(word.id)] as const)).then(
      (uses) => {
        if (isCurrent) setLoaded({ setId: id, uses: new Map(uses) });
      },
      () => {
        if (isCurrent) setLoaded({ setId: id, uses: new Map() });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [getVerbUses, id, words]);
  return loaded?.setId === id ? loaded.uses : undefined;
}

export interface VerbUsesProps {
  /** Whether a Word Meaning stands under each word of a line. */
  hasMeanings: boolean;
  /** The English of the verb. */
  meaning: string;
  uses: readonly VerbUse[];
  voice: Voice;
  audio: AudioPlayer;
  motion?: RideMotion | undefined;
  /** Hears that a line starts to play. */
  onPlay: () => void;
}

/**
 * How people use a verb, or say whether they like a hobby: up to three short lines, with the words of the
 * card marked in each, so that one sees that they never change. A tap plays a line once, and a second tap
 * stops it.
 */
export function VerbUses({ meaning, uses, ...line }: VerbUsesProps) {
  if (uses.length === 0) return null;
  return (
    <ul aria-label={`Lines with “${meaning}”`} className="verb-uses">
      {uses.map((use) => (
        <VerbLine key={use.id} use={use} {...line} />
      ))}
    </ul>
  );
}

export interface LineSignProps {
  isPlaying: boolean;
}

/** The sign at the end of a line that plays or stops at a tap. */
export function LineSign({ isPlaying }: LineSignProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="verb-use-sign">
      <path d={isPlaying ? stopSign : playSign} />
    </svg>
  );
}

export interface VerbLineProps extends Pick<
  VerbUsesProps,
  "hasMeanings" | "voice" | "audio" | "motion" | "onPlay"
> {
  use: VerbUse;
}

/** One line that a tap plays once, with the words of its card marked. */
export function VerbLine({ use, hasMeanings, voice, audio, motion, onPlay }: VerbLineProps) {
  const errorId = useId();
  const voiced = useVoiced();
  const meaning = asSentence(use.meaning);
  const line = use.lines[voice];
  const words = lineWords(line);
  const end = use.verbAt + use.verbLength;
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const isPlaying = playback.status === "playing";
  const said = useSaidSyllable({ playback, line, isOn: hasMeanings, motion });
  return (
    <li data-slot="verb-use">
      <button
        type="button"
        {...voiced}
        aria-label={rowLabel(meaning, line.syllables)}
        aria-current={isPlaying || undefined}
        aria-describedby={playback.status === "failed" ? errorId : undefined}
        onClick={() => {
          onPlay();
          playback.toggle();
        }}
        onMouseDown={keepFocus}
        onKeyDown={ignoreHeldKey}
        className="verb-use"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-ui-md">{meaning}</span>
          <span
            data-glossed={hasMeanings || undefined}
            data-said={said === undefined ? undefined : ""}
            className="verb-use-line"
          >
            <Words words={words.slice(0, use.verbAt)} said={said} hasMeanings={hasMeanings} />
            {use.verbAt > 0 && " "}
            <span className="verb-use-verb">
              <Words words={words.slice(use.verbAt, end)} said={said} hasMeanings={hasMeanings} />
            </span>
            {end < words.length && " "}
            <Words words={words.slice(end)} said={said} hasMeanings={hasMeanings} />
          </span>
        </span>
        <LineSign isPlaying={isPlaying} />
      </button>
      <div id={errorId} className="empty:hidden">
        <ClipError playback={playback} className="pb-2 text-left text-pretty" />
      </div>
    </li>
  );
}

interface WordsProps {
  words: readonly LineWord[];
  /** The syllable that the voice says now. */
  said: number | undefined;
  hasMeanings: boolean;
}

/** Some words of a line, each syllable in the colour of its tone, with the Word Meanings under them if they show. */
function Words({ words, said, hasMeanings }: WordsProps) {
  return words.map((word, index) => (
    <span key={word.from} data-now={isSaid(word, said) || undefined} className="verb-use-word">
      {!hasMeanings && index > 0 && " "}
      <span>
        {word.syllables.map(({ soundSpelling, tone, joinsNext }, at) => (
          <span key={at} className={toneText[tone]}>
            {soundSpelling}
            {joinsNext && <span className="text-muted-foreground">{keepWordWhole("-")}</span>}
          </span>
        ))}
      </span>
      {hasMeanings && <span className="verb-use-meaning">{meaningOf(word)}</span>}
    </span>
  ));
}

function isSaid({ from, syllables }: LineWord, said: number | undefined): boolean {
  return said !== undefined && said >= from && said < from + syllables.length;
}

/** A line that no phrase has is stored like a word, without the full stop. */
function asSentence(meaning: string): string {
  return /[.?!]$/.test(meaning) ? meaning : `${meaning}.`;
}

const playSign = "M8 6.2v11.6l9.5-5.8z";
const stopSign = "M7.5 7.5h9v9h-9z";

interface LoadedUses {
  readonly setId: string;
  readonly uses: UsesOfVerbs;
}
