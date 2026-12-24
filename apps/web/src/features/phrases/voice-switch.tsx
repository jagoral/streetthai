import { politeWords, voices, type Voice } from "@streetthai/content";
import { StageChoice, voiceOptions } from "../../stage/stage-controls.tsx";

export interface VoiceSwitchProps {
  /** Whose voice it changes: the Learner's, by their polite word, or the one of whoever answers. */
  of: "learner" | "local";
  voice: Voice;
  onChange: (voice: Voice) => void;
}

/** The switch for whoever says the large line, in a slot of one width so nothing beside it moves. */
export function VoiceSwitch({ of, voice, onChange }: VoiceSwitchProps) {
  const isYours = of === "learner";
  const label = isYours ? "Polite word" : "Their voice";
  return (
    <div className="flex w-61.5 shrink-0 items-center justify-end gap-2.5 grand:w-64">
      <span
        aria-hidden="true"
        className="text-ui-sm whitespace-nowrap text-muted-foreground grand:text-ui-md"
      >
        {label}
      </span>
      <StageChoice
        key={label}
        label={label}
        options={isYours ? politeOptions : voiceOptions}
        chosen={voice}
        onChoose={onChange}
        sound={isYours}
      />
    </div>
  );
}

const politeOptions = voices.map((value) => ({
  value,
  text: politeWords[value].syllable.soundSpelling,
}));
