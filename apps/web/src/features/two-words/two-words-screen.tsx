import type { Voice } from "@streetthai/content";
import { useCallback, useRef } from "react";
import { Caption } from "./two-words-caption.tsx";
import { sceneWords, twoWordsCopy, twoWordsTitle } from "./two-words-copy.ts";
import type { Animal, SpokenLibrary } from "./two-words-library.ts";
import { useTwoWords } from "./use-two-words.ts";

export interface TwoWordsScreenProps {
  readonly libraries: Readonly<Record<Voice, SpokenLibrary>>;
  readonly voice: Voice;
  readonly random: () => number;
  readonly onClose: () => void;
}

/** A street where two Thai words together make a thing happen. */
export function TwoWordsScreen({ libraries, voice, random, onClose }: TwoWordsScreenProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const library = libraries[voice];
  const { state, view, story, street, onFrame, retry } = useTwoWords({
    canvas,
    tray,
    library,
    random,
  });
  const now = useCallback(() => street.world.time, [street]);

  return (
    <main className="two-words" data-state={state}>
      <h1 className="sr-only">{twoWordsTitle}</h1>
      <canvas ref={canvas} role="img" aria-label={sceneWords(view)} />
      <button type="button" className="two-close" aria-label={twoWordsCopy.close} onClick={onClose}>
        <svg viewBox="0 0 22 22" aria-hidden="true">
          <path d="M5 5L17 17M17 5L5 17" />
        </svg>
      </button>
      <Caption words={view.caption} now={now} onFrame={onFrame} />
      <div ref={tray} className="two-tray">
        {state === "failed" && (
          <div className="two-failed" role="alert">
            <p>{twoWordsCopy.failed}</p>
            <button type="button" onClick={retry}>
              {twoWordsCopy.again}
            </button>
          </div>
        )}
        {state !== "failed" && (
          <>
            <fieldset className="two-row two-animals" disabled={state === "loading"}>
              <legend className="sr-only">{twoWordsCopy.animals}</legend>
              {view.animals.map((animal) => (
                <button
                  key={animal}
                  type="button"
                  className="two-face"
                  aria-pressed={view.animal === animal}
                  aria-label={animal}
                  onClick={() => story.pickAnimal(animal)}
                >
                  <Face animal={animal} />
                  {view.hint === animal && <Hint />}
                </button>
              ))}
            </fieldset>
            {view.qualities.length > 0 && (
              <fieldset className="two-row two-qualities">
                <legend className="sr-only">{twoWordsCopy.words}</legend>
                {view.qualities.map((quality) => (
                  <button
                    key={quality}
                    type="button"
                    className="two-word"
                    data-tone={library[quality].syllables[0]?.tone}
                    aria-pressed={view.quality === quality}
                    onClick={() => story.pickQuality(quality)}
                  >
                    {library[quality].syllables.map(({ spelling }) => spelling).join("")}
                    {view.hint === quality && <Hint />}
                  </button>
                ))}
              </fieldset>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Hint() {
  return <span className="two-hint" aria-hidden="true" />;
}

interface FaceProps {
  readonly animal: Animal;
}

function Face({ animal }: FaceProps) {
  return <img src={`/two-words/${animal}.svg`} alt="" width="52" height="52" draggable={false} />;
}
