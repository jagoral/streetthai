import type { TopicPhrase } from "@streetthai/content";
import type { ReactNode } from "react";
import { ClipError } from "../../components/play-button.tsx";
import { cn } from "../../lib/utils.ts";
import { useOwnHint } from "../about-you/own-words.ts";
import { useHighPoliteNote } from "../learner/high-polite-note.ts";
import { LearnItNext } from "../lines/learn-it-next.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { warningOf } from "../phrases/phrase-warnings.ts";
import type { PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { placeTitleClassName } from "../three-places/place-parts.tsx";
import { Answers } from "./answers.tsx";
import { BackToPhrase } from "./back-to-phrase.tsx";
import { LargeWords } from "./large-words.tsx";
import type { TipLine } from "./load-phrase.ts";
import { OtherRows } from "./other-rows.tsx";
import { Tip } from "./tip.tsx";
import type { OnePhrase } from "./use-one-phrase.ts";
import { useOpenAnswer } from "./use-open-answer.ts";
import { WhoSays } from "./who-says.tsx";

export interface PhraseBodyProps {
  card: TopicPhrase;
  voices: Pick<PhraseVoices, "voice" | "replyVoice">;
  place: PhrasesPlace;
  /** The line that its tip says, when the page brought it along. */
  tipLine?: TipLine | undefined;
  /** The large line and its sound, for the open phrase. One that only slides by with a finger has none. */
  open?: OnePhrase | undefined;
  /** The keys, when they stand under the tip. */
  keys?: ReactNode;
}

/**
 * One phrase on a phone: what it means and how it sounds, the tip, what they may say, what the talks do with it, and what
 * else belongs to it. An answer that somebody opens stands large in the place of the phrase and its tip.
 */
export function PhraseBody({ card, voices, place, tipLine, open, keys }: PhraseBodyProps) {
  const ownHint = useOwnHint();
  const whyHigh = useHighPoliteNote(open && card);
  const hint = ownHint(card.id) ?? whyHigh(card);
  const when = warningOf(card) ?? card.cue;
  const own = card.lines[voices.voice];
  const { body, style, choose } = useOpenAnswer(open ?? closed);
  const answer = open?.reply === undefined ? undefined : card.replyVariants[open.reply];
  return (
    <div className="flex flex-1 flex-col pr-[max(24px,env(safe-area-inset-right,0px))] pb-6 pl-[max(24px,env(safe-area-inset-left,0px))]">
      <div ref={body} style={style} className="@container relative flex flex-col">
        {answer !== undefined && (
          <BackToPhrase card={card} onBack={(at) => choose(undefined, at)} />
        )}
        <div data-slot="card-head">
          <WhoSays
            id={card.id}
            line={open?.line ?? own}
            isAnswer={answer !== undefined}
            className="pt-3.5 text-ui-note text-muted-foreground compact:pt-1"
          />
          <h1
            tabIndex={-1}
            className={cn(placeTitleClassName, "outline-none compact:text-[1.625rem]")}
          >
            {(answer ?? card).meaning}
          </h1>
        </div>
        {answer === undefined && hint !== undefined && (
          <p data-slot="own-hint" className="pt-1 text-ui-note text-pretty text-muted-foreground">
            {hint}
          </p>
        )}
        {answer === undefined && when !== undefined && (
          <p data-slot="card-when" className="pt-1 text-ui-note text-pretty text-muted-foreground">
            {when}
          </p>
        )}
        <div data-slot="card-strokes">
          <LargeWords
            key={open?.reply ?? "own"}
            line={open?.line ?? own}
            ride={open?.ride}
            className="pt-6 compact:pt-3.5"
          />
        </div>
        {open !== undefined && <ClipError playback={open.playback} className="pt-2 text-left" />}
        {answer === undefined && (
          <Tip card={card} place={place} brought={tipLine} className="pt-5 compact:pt-3.5" />
        )}
      </div>
      {keys}
      <Answers
        card={card}
        voices={voices}
        access={place.access}
        large={open && { ...open, choose }}
        className="pt-5.5 compact:pt-4"
      />
      {own.clip !== undefined && (
        <LearnItNext key={card.id} id={card.id} hasPromise className="pt-4" />
      )}
      <OtherRows card={card} place={place} isBeside={open === undefined} className="pt-4" />
    </div>
  );
}

const closed: Pick<OnePhrase, "reply" | "choose"> = { reply: undefined, choose() {} };
