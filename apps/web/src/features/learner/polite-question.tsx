import { politeWords, voices, type Voice } from "@streetthai/content";
import { keepFocus } from "../../stage/stage-keys.ts";

export interface PoliteQuestionProps {
  onChoose: (voice: Voice) => void;
}

/**
 * Asks on Home of a desktop for the polite word, while the Learner has never chosen one. None of the two is
 * marked, because Home only stands with kráp until somebody says so. After the choice it is gone; Settings and the
 * page of a phrase change the word later.
 */
export function PoliteQuestion({ onChoose }: PoliteQuestionProps) {
  return (
    <div
      role="group"
      aria-label="Polite word"
      className="ml-auto flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1"
    >
      <p className="mr-1.5 text-ui-sm text-muted-foreground grand:text-ui-md">
        Men usually say <PoliteSound voice="male" />, women usually say{" "}
        <PoliteSound voice="female" />. Which do you say?
      </p>
      {voices.map((voice) => (
        <button
          key={voice}
          type="button"
          data-option=""
          onMouseDown={keepFocus}
          onClick={() => onChoose(voice)}
          className="h-11 min-w-17.5 rounded-full bg-card px-3.5 font-sound text-ui-md font-semibold text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100"
        >
          {politeWords[voice].syllable.soundSpelling}
        </button>
      ))}
    </div>
  );
}

interface PoliteSoundProps {
  voice: Voice;
}

function PoliteSound({ voice }: PoliteSoundProps) {
  return (
    <span className="font-sound font-semibold text-foreground">
      {politeWords[voice].syllable.soundSpelling}
    </span>
  );
}
