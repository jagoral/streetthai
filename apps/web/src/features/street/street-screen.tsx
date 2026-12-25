import type { Voice } from "@streetthai/content";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Clock } from "../../billing/clock.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { ballWords, headingOf, missedWords, streetTitle } from "./street-copy.ts";
import { spokenLine, StreetToneLine } from "./street-line.tsx";
import type { StreetView } from "./street-story.ts";
import type { StreetLine, StreetLineId, StreetTalk } from "./street-talk.ts";
import { useStreet, type Street } from "./use-street.ts";

export interface StreetScreenProps {
  talks: Readonly<Record<Voice, StreetTalk>>;
  voice: Voice;
  clock: Clock;
  random: () => number;
  onLeave: () => void;
}

/**
 * The street in the dark: a lane whose only light is people speaking Thai. The page is dark in both themes,
 * because it is night there.
 */
export function StreetScreen({ talks, voice, clock, random, onLeave }: StreetScreenProps) {
  const street = useStreet({ talks, voice, clock, random });
  const { canvas, ball, view, talk, isReady, hasFailed, retry, act } = street;
  const { stage, answers } = view;

  useEffect(() => {
    const listening = new AbortController();
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
        const chosen = answers[Number(event.key) - 1];
        if (event.key === "Escape") onLeave();
        else if (chosen !== undefined) act({ type: "answer", id: chosen });
      },
      { signal: listening.signal },
    );
    return () => listening.abort();
  }, [answers, act, onLeave]);

  return (
    <main className="dark street" data-stage={stage} data-ready={isReady ? "" : undefined}>
      <h1 className="sr-only">{streetTitle}</h1>
      <canvas ref={canvas} aria-hidden className="street-picture" />
      <div aria-hidden className="street-shade" data-shown={hasShade(view) ? "" : undefined} />
      <button type="button" className="street-close" aria-label="Leave the lane" onClick={onLeave}>
        <CloseIcon className="size-6" />
        {stage === "end" && <span className="street-come">Leave the lane</span>}
      </button>
      {hasFailed ? (
        <div role="alert" className="street-top">
          <p className="street-title">The lane did not load.</p>
          <p className="street-text">Check the connection.</p>
          <button type="button" className="street-quiet" onClick={retry}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <Top street={street} talks={talks} />
          <Bottom street={street} ball={ball} />
        </>
      )}
      <p role="status" className="sr-only">
        {statusOf(view, talk)}
      </p>
    </main>
  );
}

function hasShade({ stage }: StreetView): boolean {
  return stage === "read" || stage === "end" || stage === "cook";
}

/** What a screen reader says as the page changes: the words over the lane, and a line after its voice. */
function statusOf(view: StreetView, talk: StreetTalk): string {
  const heading = headingOf(view, talk);
  if (heading !== undefined) return [heading.title, heading.text].filter(Boolean).join(" ");
  const { line, isRead, missed } = view;
  if (line === undefined || !isRead) return "";
  const { by, meaning } = talk[line];
  const why = missed === undefined ? "" : ` ${missedWords[missed] ?? ""}`;
  return `${by === "lek" ? "Lek said" : "You said"}: ${meaning}${why}`;
}

interface TopProps {
  street: Street;
  talks: Readonly<Record<Voice, StreetTalk>>;
}

/** What hangs in the dark over the lane: a line, or a few words. */
function Top({ street, talks }: TopProps) {
  const { view, talk, act, followLine } = street;
  const { stage, line, isRead, isFirst, answered, missed } = view;
  const heading = headingOf(view, talk);
  if (stage === "end")
    return (
      <div className="street-top street-come">
        <p className="street-text">Your three lines. Tap one to hear it.</p>
        <ul className="contents">
          {(["hungry", "order", "thanks"] as const).map((id) => (
            <li key={id} className="w-full">
              <HeardLine street={street} id={id} size="small" />
              <p className="street-small">{talk[id].meaning}</p>
            </li>
          ))}
        </ul>
      </div>
    );
  if (heading !== undefined)
    return (
      <div key={`${stage}-${line}-${answered}`} className="street-top street-come">
        {heading.before !== undefined && <p className="street-text">{heading.before}</p>}
        <p className="street-title">{heading.title}</p>
        {heading.text !== undefined && <p className="street-text">{heading.text}</p>}
        {stage === "your-turn" && line !== undefined && (
          <>
            <StreetToneLine line={talk[line]} size="small" hasWords={isRead} isWaiting={!isRead} />
            {!isRead && (
              <button type="button" className="street-quiet" onClick={() => act({ type: "help" })}>
                Show the words
              </button>
            )}
          </>
        )}
      </div>
    );
  if (line === undefined) return null;
  const said = talk[line];
  return (
    <div key={line} className="street-top">
      {stage === "read" ? (
        <HeardLine street={street} id={line} size="large" />
      ) : (
        <StreetToneLine
          line={said}
          size="large"
          hasWords={isRead}
          follow={followLine(line)}
          isWaiting
        />
      )}
      {isRead && <p className="street-meaning street-come">{said.meaning}</p>}
      {missed !== undefined && <p className="street-text street-come">{missedWords[missed]}</p>}
      {isFirst === true && (
        <p className="street-text street-come">
          Tap the line to hear it again, and say it aloud. Men say{" "}
          <PoliteWord line={talks.male[line]} />. Women say <PoliteWord line={talks.female[line]} />
          .
        </p>
      )}
    </div>
  );
}

interface PoliteWordProps {
  line: StreetLine;
}

function PoliteWord({ line }: PoliteWordProps) {
  return (
    <span lang="th-Latn" className="font-sound font-semibold text-foreground">
      {line.syllables.at(-1)?.spelling}
    </span>
  );
}

interface HeardLineProps {
  street: Street;
  id: StreetLineId;
  size: "large" | "small";
}

/** A line that was heard. A tap plays it again. */
function HeardLine({ street: { talk, act, followLine }, id, size }: HeardLineProps) {
  const line = talk[id];
  return (
    <button
      type="button"
      className="street-heard"
      aria-label={`Hear again: ${spokenLine(line)}. ${line.meaning}`}
      onClick={() => act({ type: "hear", id })}
    >
      <StreetToneLine line={line} size={size} hasWords follow={followLine(id)} />
    </button>
  );
}

interface BottomProps {
  street: Street;
  ball: Street["ball"];
}

/** What the Learner can do now: the ball, and the answers above it. */
function Bottom({ street, ball }: BottomProps) {
  const { view, talk, act, followLine, isReady } = street;
  const { answers, line, stage, ball: does } = view;
  const button = useRef<HTMLButtonElement>(null);
  const wasReady = useRef(false);

  useEffect(() => {
    if (does === undefined || !isReady) return;
    if (wasReady.current) button.current?.focus({ preventScroll: true });
    wasReady.current = true;
  }, [does, stage, isReady]);

  return (
    <div className="street-bottom">
      {answers.length > 0 && (
        <ul className="street-answers">
          {answers.map((id, index) => (
            <li
              key={id}
              className="street-answer street-come"
              data-sounds={line === id ? "" : undefined}
              style={delay(index)}
            >
              <button
                type="button"
                className="street-hear"
                aria-label={`Hear answer ${index + 1}`}
                onClick={() => act({ type: "hear", id })}
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
                  <path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.4-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6Z" />
                </svg>
              </button>
              <button
                type="button"
                className="street-choose"
                aria-label={`Answer ${index + 1}: ${spokenLine(talk[id])}`}
                onClick={() => act({ type: "answer", id })}
              >
                <StreetToneLine
                  line={talk[id]}
                  size="answer"
                  hasWords={false}
                  follow={followLine(id)}
                  isWaiting
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        ref={button}
        type="button"
        className="street-ball"
        data-small={stage === "choose" ? "" : undefined}
        disabled={does === undefined || !isReady}
        onClick={() => act({ type: "ball" })}
      >
        <span ref={ball} aria-hidden className="street-ball-face" />
        <span className="street-ball-words">{does === undefined ? "" : ballWords[does]}</span>
      </button>
    </div>
  );
}

function delay(index: number): CSSProperties {
  return { animationDelay: `${index * 90}ms` };
}
