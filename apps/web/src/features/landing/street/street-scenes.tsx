import { Fragment, type ReactNode } from "react";
import { cn } from "../../../lib/utils.ts";
import { English, PlayMark, SayButton } from "./say-button.tsx";
import { SpokenLine } from "./spoken-line.tsx";
import {
  saidWith,
  type SaidLine,
  type StreetContent,
  type StreetLineId,
} from "./street-content.ts";
import type { StreetAnswer, StreetChoice } from "./street-film.ts";
import { streetWords, swapLabel, typeset, type countedWords } from "./street-words.ts";

export interface StreetScenesProps {
  street: StreetContent;
  words: ReturnType<typeof countedWords>;
  choice: StreetChoice;
  onSay: (button: HTMLElement) => void;
  onChangeWord: (button: HTMLElement) => void;
  onAnswer: (answer: StreetAnswer) => void;
  onGoTo: (place: "far" | "near", button: HTMLElement) => void;
  first: ReactNode;
  last: ReactNode;
}

export function StreetScenes({
  street: { lines, topics },
  words,
  choice,
  onSay,
  onChangeWord,
  onAnswer,
  onGoTo,
  first,
  last,
}: StreetScenesProps) {
  const saidIn = (id: StreetLineId) => saidWith(lines[id], choice.isOther);
  const button = (id: StreetLineId) => ({ id, line: lines[id], said: saidIn(id), onSay });
  const yours = (id: StreetLineId) => ({ ...button(id), onChangeWord });
  const otherAnswer = choice.answer === "eaten" ? "hungry" : "eaten";

  return (
    <>
      <section className="scene" id="street-glass" data-stop="glass" aria-labelledby="street-title">
        <h1 id="street-title" className="large-title">
          <Lines of={streetWords.title} isLoose />
        </h1>
        <SayButton {...yours("order")}>
          <i className="hear-it">{streetWords.hear}</i>
        </SayButton>
        {first}
      </section>

      <svg id="street-nearby" className="street-world" aria-hidden="true" />
      <section
        className="scene is-gone"
        id="street-app"
        data-stop="app"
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
            <Unseen id={id} said={saidIn(id)} />
          </button>
        ))}
      </section>

      <section className="scene is-gone" id="street-stall" data-stop="stall">
        <SayButton {...button("percent")} />
        <h2>
          <Lines of={streetWords.stall} />
        </h2>
      </section>

      <section className="scene is-gone" id="street-ride" data-stop="ride">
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
          <Unseen id="stop" said={lines.stop.said} />
        </button>
      </section>

      <section className="scene is-gone" id="street-driver" data-stop="driver">
        <SayButton {...button("ahead")} breakAfterWordNumber={2} />
      </section>

      <section className="scene is-gone" id="street-tone" data-stop="near">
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
              <PlayMark />
              {lines[place].meaning}
              <Unseen id={place} said={lines[place].said} />
            </button>
          ))}
        </div>
      </section>

      <section className="scene is-gone" id="street-door" data-stop="door">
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

      <section className="scene is-gone" id="street-lights" data-stop="lights">
        <h2 className="title">
          <Lines of={words.lights} />
        </h2>
        <p id="street-free-names">
          {words.freeNames.map((name, index) => (
            <Fragment key={name}>
              {index > 0 && ", "}
              <span>{name}</span>
            </Fragment>
          ))}
        </p>
        <p id="street-light-hint">
          <span className="for-mouse">{streetWords.lights.hint.mouse}</span>
          <span className="for-touch">{streetWords.lights.hint.touch}</span>
        </p>
        <a id="street-see-all" href="#all-topics">
          {words.seeAll}
        </a>
        <div id="street-bulbs">
          {topics.map(({ title, isFree }, index) => (
            <button
              key={title}
              type="button"
              className={cn("bulb", isFree && "is-free")}
              data-at={index}
              aria-label={isFree ? `${title}, free` : title}
            >
              <TopicName title={title} isFree={isFree} />
            </button>
          ))}
        </div>
      </section>

      <section className="scene is-gone" id="street-end" data-stop="end">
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

interface TopicNameProps {
  title: string;
  isFree: boolean;
}

export function TopicName({ title, isFree }: TopicNameProps) {
  return (
    <span>
      {title}
      {isFree && (
        <>
          &nbsp;<b>{streetWords.free}</b>
        </>
      )}
    </span>
  );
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
