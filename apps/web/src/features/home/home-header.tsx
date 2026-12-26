import { politeWords, type Voice } from "@streetthai/content";
import type { ReactNode } from "react";
import { StageChoice, politeOptions } from "../../stage/stage-controls.tsx";

export interface HomeHeaderProps {
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
}

/** The top of Home on a desktop: the name of the app, and the polite word. */
export function HomeHeader({ voice, onVoiceChange }: HomeHeaderProps) {
  return (
    <header className="flex min-h-11 shrink-0 items-center gap-3.5">
      <div className="flex flex-1 items-baseline gap-3.5">
        <h1 tabIndex={-1} className="text-ui-xl font-medium outline-none">
          StreetThai
        </h1>
        <p className="text-ui-md text-muted-foreground">Say it in Thai</p>
      </div>
      <p className="text-ui-sm text-muted-foreground grand:text-ui-md">
        Men usually say <PoliteSound voice="male" />, women usually say{" "}
        <PoliteSound voice="female" />.
      </p>
      <StageChoice
        label="Polite word"
        options={politeOptions}
        chosen={voice}
        onChoose={onVoiceChange}
        sound
      />
    </header>
  );
}

interface PoliteSoundProps {
  voice: Voice;
}

function PoliteSound({ voice }: PoliteSoundProps): ReactNode {
  return (
    <span className="font-sound font-semibold text-foreground">
      {politeWords[voice].syllable.soundSpelling}
    </span>
  );
}
