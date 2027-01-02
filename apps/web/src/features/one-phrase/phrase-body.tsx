import type { TopicPhrase } from "@streetthai/content";
import type { ReactNode } from "react";
import { ClipError } from "../../components/play-button.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { useOwnHint } from "../conversation/own-words.ts";
import { useHighPoliteNote } from "../learner/high-polite-note.ts";
import { LearnItNext } from "../lines/learn-it-next.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { warningOf } from "../phrases/phrase-warnings.ts";
import type { PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { placeTitleClassName } from "../three-places/place-parts.tsx";
import { Answers } from "./answers.tsx";
import { LargeWords } from "./large-words.tsx";
import type { TipLine } from "./load-phrase.ts";
import { OtherRows } from "./other-rows.tsx";
import { Tip } from "./tip.tsx";

export interface PhraseBodyProps {
  card: TopicPhrase;
  voices: Pick<PhraseVoices, "voice" | "replyVoice">;
  place: PhrasesPlace;
  /** The line that its tip says, when the page brought it along. */
  tipLine?: TipLine | undefined;
  /** What plays, for the open phrase. One that only slides by with a finger has none. */
  sound?: PhraseSound | undefined;
  /** The keys, when they stand under the tip. */
  keys?: ReactNode;
}

export interface PhraseSound {
  readonly playback: ClipPlayback;
  readonly ride: BallRide;
}

/**
 * One phrase on a phone: what it means and how it sounds, the tip, what they may say, what the talks do with it, and what
 * else belongs to it.
 */
export function PhraseBody({ card, voices, place, tipLine, sound, keys }: PhraseBodyProps) {
  const ownHint = useOwnHint();
  const whyHigh = useHighPoliteNote(sound && card);
  const hint = ownHint(card.id) ?? whyHigh(card);
  const when = warningOf(card) ?? card.cue;
  const line = card.lines[voices.voice];
  return (
    <div className="flex flex-1 flex-col pr-[max(24px,env(safe-area-inset-right,0px))] pb-6 pl-[max(24px,env(safe-area-inset-left,0px))]">
      <p className="pt-3.5 text-ui-note text-muted-foreground compact:pt-1">You say</p>
      <h1 tabIndex={-1} className={cn(placeTitleClassName, "compact:text-[1.625rem]")}>
        {card.meaning}
      </h1>
      {hint !== undefined && (
        <p data-slot="own-hint" className="pt-1 text-ui-note text-pretty text-muted-foreground">
          {hint}
        </p>
      )}
      {when !== undefined && (
        <p data-slot="card-when" className="pt-1 text-ui-note text-pretty text-muted-foreground">
          {when}
        </p>
      )}
      <LargeWords line={line} ride={sound?.ride} className="pt-6 compact:pt-3.5" />
      {sound !== undefined && <ClipError playback={sound.playback} className="pt-2 text-left" />}
      <Tip card={card} place={place} brought={tipLine} className="pt-5 compact:pt-3.5" />
      {keys}
      <Answers
        card={card}
        voices={voices}
        access={place.access}
        preload={sound !== undefined}
        className="pt-5.5 compact:pt-4"
      />
      {line.clip !== undefined && (
        <LearnItNext key={card.id} id={card.id} hasPromise className="pt-4" />
      )}
      <OtherRows card={card} place={place} className="pt-4" />
    </div>
  );
}
