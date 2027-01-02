import type { TopicPhrase } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState } from "react";
import { ListStage } from "../../stage/list-stage.tsx";
import { StageFrame, largestWords } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { useOwnHint } from "../about-you/own-words.ts";
import { useHighPoliteNote } from "../learner/high-polite-note.ts";
import { KeysOnStage, stagePillClassName } from "../lines/keys-on-stage.tsx";
import { LearnItNext } from "../lines/learn-it-next.tsx";
import { LinesPane } from "../lines/lines-pane.tsx";
import { usePhraseVoices } from "../phrases/phrase-voices.tsx";
import { warningOf } from "../phrases/phrase-warnings.ts";
import { usePhrasesPlace, type PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { SaveMessage } from "../saved/save-button.tsx";
import { useSavedHere } from "../saved/use-saved.tsx";
import { where } from "../three-places/where.ts";
import { Answers } from "./answers.tsx";
import { BackToPhrase } from "./back-to-phrase.tsx";
import { explainedLine } from "./explained-line.ts";
import { LargeWords } from "./large-words.tsx";
import type { LoadedPhrase } from "./load-phrase.ts";
import { OtherRows } from "./other-rows.tsx";
import { PhraseDotsOnStage } from "./phrase-dots-on-stage.tsx";
import type { PhraseSearch } from "./phrase-search.ts";
import { SaidAnswer } from "./said-answer.tsx";
import { SavePill } from "./save-pill.tsx";
import { Tip } from "./tip.tsx";
import { useLineList } from "./use-line-list.ts";
import { useOnePhrase } from "./use-one-phrase.ts";
import { useOpenAnswer } from "./use-open-answer.ts";
import { WhoSays } from "./who-says.tsx";

export interface PhraseOnDesktopProps {
  loaded: LoadedPhrase;
  search: PhraseSearch;
}

/** One phrase on a laptop, beside the lines of the list that opened it. */
export function PhraseOnDesktop({ loaded, search }: PhraseOnDesktopProps) {
  const { card } = loaded;
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const place = usePhrasesPlace();
  const { way, scrolled, groups, search: besideSearch } = useLineList(card, search, place);
  const [sound, setSound] = useState<StageSound>(silent);
  useEffect(() => {
    focusReturn.follow("lines", card.id);
  }, [card.id, focusReturn]);
  return (
    <ListStage
      list={
        <LinesPane
          back={way}
          scrolled={scrolled}
          groups={groups.map(({ title, phrases }) => ({
            title,
            rows: phrases.map(({ id, meaning }) => ({
              id,
              title: meaning,
              detail: warningOf({ id }),
            })),
          }))}
          openId={card.id}
          linkOf={(id) => ({ to: where.phrase, params: { id }, search: besideSearch })}
          isPlaying={sound.isPlaying}
          onReplay={sound.toggle}
        />
      }
    >
      <PhraseOnStage key={card.id} loaded={loaded} place={place} onSound={setSound} />
    </ListStage>
  );
}

/** What the row of the open phrase has to know of its sound. */
interface StageSound {
  readonly isPlaying: boolean;
  readonly toggle: () => void;
}

interface PhraseOnStageProps {
  loaded: LoadedPhrase;
  place: PhrasesPlace;
  onSound: (sound: StageSound) => void;
}

function PhraseOnStage({ loaded: { card, tipLine }, place, onSound }: PhraseOnStageProps) {
  const { meaningsSetting, stage } = useRouteContext({ from: "__root__" });
  const voices = usePhraseVoices();
  const { save } = useSavedHere();
  const window = useStageWindow();
  const [playsAtOnce] = useState(() => stage.takePlay(card.id));
  const open = useOnePhrase(card, voices, playsAtOnce);
  const { holdOut, label, line, playback, reply, ride } = open;
  const { body, style, choose } = useOpenAnswer(open);
  const answer = reply === undefined ? undefined : card.replyVariants[reply];
  const { status, toggle } = playback;
  const hasClip = line.clip !== undefined;
  const switchMeanings = () => meaningsSetting.set(!meaningsSetting.isOn());
  useStageKeys({
    " ": hasClip ? toggle : undefined,
    w: switchMeanings,
    W: switchMeanings,
  });
  useLayoutEffect(
    () => onSound({ isPlaying: status === "playing", toggle }),
    [onSound, status, toggle],
  );
  return (
    <StageFrame
      controls={
        <PhraseDotsOnStage card={card} voices={voices} explained={explainedLine(card, open)} />
      }
      className="pb-10"
    >
      <div ref={body} style={style} className="@container relative flex flex-col">
        {answer !== undefined && (
          <BackToPhrase card={card} onBack={(at) => choose(undefined, at)} />
        )}
        <div data-slot="card-head">
          <WhoSays
            id={card.id}
            line={line}
            isAnswer={answer !== undefined}
            className="pt-3 text-ui-sm text-muted-foreground"
          />
          <h2 tabIndex={-1} className="text-ui-title text-balance outline-none wrap-anywhere">
            {(answer ?? card).meaning}
          </h2>
        </div>
        {answer === undefined && <When card={card} />}
        <div data-slot="card-strokes">
          <LargeWords
            key={reply ?? "own"}
            line={line}
            ride={ride}
            largest={largestWords(window).largest * window.scale}
            className="pt-8"
          />
        </div>
      </div>
      <KeysOnStage label={label} playback={playback} ride={ride} hasClip={hasClip} onShow={holdOut}>
        {answer === undefined && <SavePill save={save} className={stagePillClassName} />}
        <SaveMessage save={save} className="text-ui-sm" />
      </KeysOnStage>
      <SaidAnswer card={card} open={open} />
      <Tip card={card} place={place} brought={tipLine} className="max-w-190 pt-7 text-ui-lead" />
      <Answers
        card={card}
        voices={voices}
        access={place.access}
        large={{ ...open, choose }}
        areCards
        className="pt-7"
      />
      {card.lines[voices.voice].clip !== undefined && (
        <LearnItNext id={card.id} hasPromise className="pt-5" />
      )}
      <OtherRows card={card} place={place} className="max-w-160 pt-3" />
    </StageFrame>
  );
}

interface WhenProps {
  card: TopicPhrase;
}

/** What to say in place of the example, and when to say it, for the few phrases that need it. */
function When({ card }: WhenProps) {
  const ownHint = useOwnHint();
  const whyHigh = useHighPoliteNote(card);
  const hint = ownHint(card.id) ?? whyHigh(card);
  const when = warningOf(card) ?? card.cue;
  return (
    <>
      {hint !== undefined && (
        <p data-slot="own-hint" className="max-w-190 pt-1 text-ui-md text-muted-foreground">
          {hint}
        </p>
      )}
      {when !== undefined && (
        <p data-slot="card-when" className="max-w-190 pt-1 text-ui-md text-muted-foreground">
          {when}
        </p>
      )}
    </>
  );
}

const silent: StageSound = { isPlaying: false, toggle() {} };
