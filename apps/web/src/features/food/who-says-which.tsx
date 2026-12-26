import { politeWords, type Voice } from "@streetthai/content";

interface WhoSaysWhichProps {
  /** Says "usually say" once, for a place with one row. */
  readonly isShort?: boolean;
  readonly className?: string;
}

/** Who usually says which polite word, in the words of Settings. It stands beside the choice. */
export function WhoSaysWhich({ isShort = false, className }: WhoSaysWhichProps) {
  return (
    <p className={className}>
      Men usually say <PoliteSound voice="male" />, women{!isShort && " usually say"}{" "}
      <PoliteSound voice="female" />.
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
