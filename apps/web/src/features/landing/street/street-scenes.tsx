import { Fragment, type ReactNode } from "react";
import { cn } from "../../../lib/utils.ts";
import { ChangeWord, English, PlayDisc, SayButton, type SayButtonProps } from "./say-button.tsx";
import { SpokenLine } from "./spoken-line.tsx";
import {
  saidWith,
  type SaidLine,
  type StreetContent,
  type StreetLineId,
  type TopicSamples,
} from "./street-content.ts";
import type { StreetAnswer, StreetChoice } from "./street-film.ts";
import { TopicCards } from "./topic-card.tsx";
import { TopicLights } from "./topic-lights.tsx";
import { streetWords, swapLabel, typeset, type countedWords } from "./street-words.ts";

export interface StreetScenesProps {
  street: StreetContent;
  samples: TopicSamples;
  words: ReturnType<typeof countedWords>;
  choice: StreetChoice;
  onSay: (button: HTMLElement) => void;
  onChangeWord: NonNullable<SayButtonProps["onChangeWord"]>;
  onAnswer: (answer: StreetAnswer) => void;
  onChooseTopic: (at: number) => void;
  onSayTopic: (at: number) => void;
  onGoTo: (place: "far" | "near", button: HTMLElement) => void;
  first: ReactNode;
  last: ReactNode;
}

export function StreetScenes({
  street: { lines, topics },
  samples,
  words,
  choice,
  onSay,
  onChangeWord,
  onAnswer,
  onChooseTopic,
  onSayTopic,
  onGoTo,
  first,
  last,
}: StreetScenesProps) {
  const saidIn = (id: StreetLineId) => saidWith(lines[id], choice.voice);
  const button = (id: StreetLineId) => ({ id, line: lines[id], said: saidIn(id), onSay });
  const yours = (id: StreetLineId) => ({ ...button(id), onChangeWord });
  const otherAnswer = choice.answer === "eaten" ? "hungry" : "eaten";

  return (
    <>
      <section
        className="scene"
        id="street-glass"
        data-stop="glass"
        tabIndex={-1}
        aria-labelledby="street-title"
      >
        <h1 id="street-title" className="large-title">
          <Lines of={streetWords.title} isLoose />
        </h1>
        <SayButton {...yours("order")} label={streetWords.hear} />
        {first}
      </section>

      <div id="street-nearby" className="street-world" aria-hidden="true" />
      <section
        className="scene is-gone"
        id="street-app"
        data-stop="app"
        tabIndex={-1}
        aria-label="The app on a phone"
      >
        <p className="why">{streetWords.app}</p>
        {(["order", "sure", "percent"] as const).map((id) => (
          <button
            key={id}
            type="button"
            className="over-picture"
            data-part={id}
            aria-label={`Hear “${typeset(lines[id].meaning)}”`}
            onClick={({ currentTarget }) => onSay(currentTarget)}
          >
            {id === "order" && <PlayDisc />}
            <Unseen id={id} said={saidIn(id)} />
          </button>
        ))}
      </section>

      <section className="scene is-gone" id="street-stall" data-stop="stall" tabIndex={-1}>
        <SayButton {...button("percent")} />
        <h2>
          <Lines of={streetWords.stall} />
        </h2>
      </section>

      <section className="scene is-gone" id="street-ride" data-stop="ride" tabIndex={-1}>
        <h2 className="title">
          <Lines of={streetWords.ride} />
        </h2>
        <button
          type="button"
          id="street-road"
          className="say"
          aria-label={`Hear “${typeset(lines.stop.meaning)}”`}
          onClick={({ currentTarget }) => onSay(currentTarget)}
        >
          <English meaning={lines.stop.meaning} />
          <Unseen id="stop" said={saidIn("stop")} />
        </button>
        <ChangeWord said={saidIn("stop")} onChange={onChangeWord} />
      </section>

      <section className="scene is-gone" id="street-driver" data-stop="driver" tabIndex={-1}>
        <SayButton {...button("ahead")} breakAfterWordNumber={2} />
      </section>

      <section className="scene is-gone" id="street-tone" data-stop="near" tabIndex={-1}>
        <h2 className="title">
          <Lines of={streetWords.tone.title} />
        </h2>
        <BentWord far={lines.far.said} near={lines.near.said} />
        <div className="picks">
          {(["far", "near"] as const).map((place) => (
            <button
              key={place}
              type="button"
              className="pick"
              data-to={place}
              aria-label={`Hear ${spelledWord(lines[place].said)}, ${lines[place].meaning}`}
              onClick={({ currentTarget }) => onGoTo(place, currentTarget)}
            >
              <PlayDisc />
              {lines[place].meaning}
              <Unseen id={place} said={lines[place].said} />
            </button>
          ))}
        </div>
      </section>

      <section className="scene is-gone" id="street-door" data-stop="door" tabIndex={-1}>
        <h2 className="title">
          <Lines of={streetWords.bee.title} />
        </h2>
        <p className="aside">{streetWords.bee.aside}</p>
        <ol>
          <li>
            <div className="answers">
              <SayButton {...yours("eaten")} by="You" isOut={choice.answer !== "eaten"} />
              <SayButton {...yours("hungry")} by="You" isOut={choice.answer !== "hungry"} />
            </div>
            <button
              type="button"
              id="street-swap"
              aria-label={swapLabel(lines[otherAnswer].meaning)}
              onClick={() => onAnswer(otherAnswer)}
            >
              {(["hungry", "eaten"] as const).map((id) => (
                <span key={id} className={cn(id !== otherAnswer && "is-out")}>
                  {swapLabel(lines[id].meaning)}
                </span>
              ))}
            </button>
          </li>
          <li>
            <div className="answers">
              <SayButton {...button("glad")} by="Bee" isOut={choice.answer !== "eaten"} />
              <SayButton {...button("come")} by="Bee" isOut={choice.answer !== "hungry"} />
            </div>
          </li>
        </ol>
      </section>

      <i className="scene is-gone" id="street-beam" data-stop="lights" aria-hidden="true" />
      <section className="scene is-gone" id="street-lights" data-stop="lights" tabIndex={-1}>
        <h2 className="title">
          <Lines of={words.lights} />
        </h2>
        {(["roof", "last-light"] as const).map((stop) => (
          <p key={stop} className={cn("title further", stop)} aria-hidden="true">
            <Lines of={streetWords.lights.further[stop]} />
          </p>
        ))}
        <p className="further price" aria-hidden="true">
          {words.withPass}
        </p>
        <p id="street-light-hint">
          <span className="row">{streetWords.lights.hint.what}</span>{" "}
          <span className="row">
            <span className="for-mouse">{streetWords.lights.hint.mouse}</span>
            <span className="for-touch">{streetWords.lights.hint.touch}</span>
          </span>
        </p>
        <a
          id="street-see-all"
          href="#all-topics"
          onClick={(event) => {
            const list = document.querySelector<HTMLElement>("#all-topics");
            if (list === null) return;
            event.preventDefault();
            list.scrollIntoView({ block: "start", behavior: "instant" });
            list.focus({ preventScroll: true });
          }}
        >
          {words.seeAll}
        </a>
        <TopicLights
          topics={topics}
          samples={samples}
          chosen={choice.topicAt}
          onChoose={onChooseTopic}
          onSay={onSayTopic}
        />
      </section>
      <section
        className="scene is-gone"
        id="street-topic"
        data-stop="lights"
        tabIndex={-1}
        aria-label={streetWords.lights.chosen}
      >
        <i className="pool" />
        <TopicCards
          topics={topics}
          samples={samples}
          choice={choice}
          onSay={onSay}
          onChangeWord={onChangeWord}
        />
      </section>

      <section className="scene is-gone" id="street-end" data-stop="end" tabIndex={-1}>
        <h2 className="large-title">{words.end.title}</h2>
        <div className="end-words">
          <p className="lead">{words.end.line}</p>
          {last}
          <p className="trial">{words.end.trial}</p>
        </div>
        {(["percent", "ahead", "come"] as const).map((id) => (
          <SayButton key={id} {...button(id)} className="at-home" />
        ))}
      </section>
    </>
  );
}

interface LinesProps {
  of: readonly string[];
  isLoose?: boolean;
}

export function Lines({ of, isLoose = false }: LinesProps) {
  return of.map((line, index) => (
    <Fragment key={line}>
      {index > 0 && (
        <>
          {" "}
          <br className={cn(isLoose && "wide-only")} />
        </>
      )}
      {line}
    </Fragment>
  ));
}

interface UnseenProps {
  id: StreetLineId;
  said: SaidLine;
}

function Unseen({ id, said }: UnseenProps) {
  return (
    <span className="only-heard">
      <SpokenLine id={id} said={said} hasMeanings={false} />
    </span>
  );
}

interface BentWordProps {
  far: SaidLine;
  near: SaidLine;
}

function BentWord({ far, near }: BentWordProps) {
  return (
    <div className="bent-word" aria-hidden="true">
      <span className="far-word">{spelledWord(far)}</span>
      <span className="near-word">{spelledWord(near)}</span>
      <svg viewBox="0 0 1 1" preserveAspectRatio="none">
        <path vectorEffect="non-scaling-stroke" />
      </svg>
      <b className="handle">
        <i />
        <em className="hint">{streetWords.tone.hint}</em>
      </b>
    </div>
  );
}

function spelledWord({ syllables }: SaidLine): string {
  return syllables.map(({ soundSpelling }) => soundSpelling).join("-");
}
