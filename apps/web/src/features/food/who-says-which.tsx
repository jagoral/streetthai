import { politeWords, type Voice } from "@streetthai/content";

interface WhoSaysWhichProps {
  readonly className?: string;
}

/** Who usually says which polite word, in the words of Settings. It stands beside the choice. */
export function WhoSaysWhich({ className }: WhoSaysWhichProps) {
  return (
    <p className={className}>
      Men usually say <PoliteSound voice="male" />, women usually say <PoliteSound voice="female" />
      .
    </p>
  );
}

interface PoliteSoundProps {
  readonly voice: Voice;
}

function PoliteSound({ voice }: PoliteSoundProps) {
  return (
    <span className="font-sound font-semibold">{politeWords[voice].syllable.soundSpelling}</span>
  );
}
