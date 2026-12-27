import {
  lineWords,
  type ContentCatalog,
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
import { cn } from "../../lib/utils.ts";
import { ignoreHeldKey, keepFocus } from "../../stage/stage-keys.ts";
import { hasVerbUses, rowLabel } from "./set-words.ts";

/** The uses of each verb of a set, by the id of its word. */
export type UsesOfVerbs = ReadonlyMap<string, readonly VerbUse[]>;

/** The uses of the verbs of a set once they are here. Without them the words work as they always do. */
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
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [getVerbUses, id, words]);
  return loaded?.setId === id ? loaded.uses : undefined;
}

export interface VerbUsesProps {
  /** The English of the verb. */
  meaning: string;
  uses: readonly VerbUse[];
  voice: Voice;
  audio: AudioPlayer;
  /** Hears that a line starts to play. */
  onPlay: () => void;
}

/**
 * How people use a verb: up to three short lines under its picture, with the verb marked in each, so that one
 * sees that it never changes. A tap plays a line once, and a second tap stops it.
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

interface VerbLineProps extends Pick<VerbUsesProps, "voice" | "audio" | "onPlay"> {
  use: VerbUse;
}

function VerbLine({ use, voice, audio, onPlay }: VerbLineProps) {
  const errorId = useId();
  const voiced = useVoiced();
  const { verbAt } = use;
  const meaning = asSentence(use.meaning);
  const line = use.lines[voice];
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const isPlaying = playback.status === "playing";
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
          <span className="verb-use-line">
            {lineWords(line).map(({ syllables }, index) => (
              <span key={index}>
                {index > 0 && " "}
                <span className={cn(index === verbAt && "verb-use-verb")}>
                  {syllables.map(({ soundSpelling, tone, joinsNext }, at) => (
                    <span key={at} className={toneText[tone]}>
                      {soundSpelling}
                      {joinsNext && <span className="text-muted-foreground">-</span>}
                    </span>
                  ))}
                </span>
              </span>
            ))}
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
