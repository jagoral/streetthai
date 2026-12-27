import { lineWords, type VerbUse, type Voice, type WholeWordSet } from "@streetthai/content";
import { notOrQuestion } from "@streetthai/content/not-or-question";
import { getRouteApi } from "@tanstack/react-router";
import { useEffect, useId, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { meaningOf } from "../phrases/word-meanings.ts";
import { OpenWordStyles } from "./moving/open-word.tsx";
import { keepWordWhole } from "./set-words.ts";
import type { PlayAllHere } from "./use-play-all.ts";
import { VerbLine } from "./verb-uses.tsx";

export interface NotOrQuestionProps {
  set: Pick<WholeWordSet, "id">;
  playAll: Pick<PlayAllHere, "state" | "toggle">;
  audio: AudioPlayer;
  voice: Voice;
  motion?: RideMotion | undefined;
  className?: string;
}

/**
 * The note about mâi, "not", and mái, which asks, under the words of "Question words". Each of the two has its
 * stroke and no sound of its own, because mái sounds odd alone. One hears them in the two lines, which a tap
 * plays once. It is not there on another page, and not until both lines are.
 */
export function NotOrQuestion({ set, className, ...lines }: NotOrQuestionProps) {
  const uses = useLines(set.id === notOrQuestion.setId);
  const titleId = useId();
  const [question, not] = uses;
  if (question === undefined || not === undefined) return null;
  const { playAll, audio, voice, motion } = lines;
  return (
    <section
      aria-labelledby={titleId}
      data-slot="not-or-question"
      className={cn(
        "@container rounded-3xl bg-card px-4 pt-4.5 pb-3 text-card-foreground",
        className,
      )}
    >
      <OpenWordStyles />
      <div className="grid gap-x-8 gap-y-3 @2xl:grid-cols-2">
        <div>
          <h2 id={titleId} className="text-ui-lead font-semibold">
            {notOrQuestion.title}
          </h2>
          <p className="pt-1 text-ui-sm text-pretty text-muted-foreground">
            {notOrQuestion.text.replaceAll("-", keepWordWhole("-"))}
          </p>
          <div className="grid grid-cols-2 gap-2 pt-3.5">
            {[not, question].map((use) => (
              <MarkedWord key={use.id} use={use} voice={voice} />
            ))}
          </div>
        </div>
        <ul aria-labelledby={titleId} className="self-center">
          {[question, not].map((use) => (
            <VerbLine
              key={use.id}
              use={use}
              hasMeanings
              audio={audio}
              voice={voice}
              motion={motion}
              onPlay={() => {
                if (playAll.state.at !== undefined) playAll.toggle();
              }}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}

interface MarkedWordProps {
  use: VerbUse;
  voice: Voice;
}

/** The word that a line is there for, large, over its stroke and its Word Meaning. */
function MarkedWord({ use, voice }: MarkedWordProps) {
  const word = lineWords(use.lines[voice])[use.verbAt];
  if (word === undefined) return null;
  return (
    <div data-slot="marked-word" className="rounded-2xl bg-secondary/45 px-3 pt-2 pb-2.5">
      <ToneSyllables syllables={word.syllables} size="long" ring={false} />
      <p className="text-ui-md">{meaningOf(word)}</p>
    </div>
  );
}

/** The two lines once they are here, the question first, or none when they did not load. */
function useLines(isHere: boolean): readonly VerbUse[] {
  const { getVerbUses } = root.useRouteContext().content;
  const [uses, setUses] = useState<readonly VerbUse[]>([]);
  useEffect(() => {
    if (!isHere) return;
    let isCurrent = true;
    getVerbUses(notOrQuestion.id).then(
      (loaded) => {
        if (isCurrent) setUses(loaded);
      },
      () => {
        if (isCurrent) setUses([]);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [getVerbUses, isHere]);
  return isHere ? uses : [];
}

const root = getRouteApi("__root__");
