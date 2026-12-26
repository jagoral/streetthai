import type { Voice } from "@streetthai/content";
import { useCallback, useRef } from "react";
import { CloseIcon } from "../../components/close-icon.tsx";
import { Caption } from "./two-words-caption.tsx";
import { sceneWords, twoWordsCopy, twoWordsTitle } from "./two-words-copy.ts";
import { pairKind, spokenWord, type SpokenLibrary } from "./two-words-library.ts";
import { qualityOrder } from "./two-words-story.ts";
import { useTwoWords } from "./use-two-words.ts";

export interface TwoWordsScreenProps {
  readonly libraries: Readonly<Record<Voice, SpokenLibrary>>;
  readonly voice: Voice;
  readonly random: () => number;
  readonly onClose: () => void;
}

/** A street where you touch a thing, say what it is like in Thai, and it becomes like that. */
export function TwoWordsScreen({ libraries, voice, random, onClose }: TwoWordsScreenProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const library = libraries[voice];
  const others = libraries[voice === "male" ? "female" : "male"];
  const parts = useTwoWords({ canvas, tray, library, others, random });
  const { state, view, story, street, onFrame, retry } = parts;
  const now = useCallback(() => street.world.time, [street]);
  const isChosen = view.toy !== undefined;

  return (
    <main className="two-words" data-state={state}>
      <h1 className="sr-only">{twoWordsTitle}</h1>
      <canvas ref={canvas} role="img" aria-label={sceneWords(view)} />
      <button type="button" className="two-round two-close" onClick={onClose}>
        <span className="sr-only">{twoWordsCopy.close}</span>
        <CloseIcon className="two-icon" />
      </button>
      {view.hasChanged && (
        <button type="button" className="two-round two-reset" onClick={story.reset}>
          <span className="sr-only">{twoWordsCopy.reset}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12a7 7 0 1 0 2.4-5.3M5 4.500v4h4" />
          </svg>
        </button>
      )}
      <Caption words={view.caption} now={now} onFrame={onFrame} />
      {state === "failed" && (
        <div className="two-failed" role="alert">
          <p>{twoWordsCopy.failed}</p>
          <button type="button" onClick={retry}>
            {twoWordsCopy.again}
          </button>
        </div>
      )}
      <div ref={tray} className="two-tray" data-open={isChosen}>
        {state === "ready" && !isChosen && (
          <button type="button" className="sr-only" onClick={() => story.touch("cat")}>
            {twoWordsCopy.first}
          </button>
        )}
        <fieldset disabled={!isChosen}>
          <legend className="sr-only">{twoWordsCopy.words}</legend>
          {qualityOrder.map((quality) => {
            const { syllables, meaning } = spokenWord(library, quality);
            const isFitting = view.toy === undefined || pairKind(view.toy, quality) !== "never";
            return (
              <button
                key={quality}
                type="button"
                className="two-word"
                data-tone={syllables[0]?.tone}
                data-fitting={isFitting}
                aria-pressed={view.qualities.includes(quality)}
                onClick={() => story.say(quality)}
              >
                <span>{syllables.map(({ spelling }) => spelling).join("-")}</span>
                {view.known.has(quality) && <small>{meaning}</small>}
                {view.hint?.quality === quality && <span className="two-hint" aria-hidden="true" />}
              </button>
            );
          })}
        </fieldset>
      </div>
    </main>
  );
}
