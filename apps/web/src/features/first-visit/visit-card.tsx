import { SpeakerCard, type Speaker } from "../daily-talk/speaker-card.tsx";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";
import type { VisitLine } from "./visit-lines.ts";
import { useVisitNow } from "./visit-now.ts";
import { useVisitLine } from "./words-that-sound.tsx";

export interface VisitCardProps {
  who: "ploy" | "woman";
  /** What they say, the sentences in their order. */
  says: readonly VisitLine[];
  /** Shows the English, when it gives nothing away. */
  isInEnglish?: boolean;
  isHushed?: boolean;
  /** Answers stand under it, and need the room. */
  isSmall?: boolean;
  /** Nobody speaks by themselves, because this was heard already. */
  isSilentAtFirst?: boolean;
  onHeard?: (end: LineEnd) => void;
}

/** What Ploy or the woman on the stairs says. Its small button only writes it down, so the Learner still finds out. */
export function VisitCard({
  who,
  says,
  isInEnglish = false,
  isHushed = false,
  isSmall = false,
  isSilentAtFirst = false,
  onHeard,
}: VisitCardProps) {
  const now = useVisitNow();
  const last = says.at(-1);
  if (last === undefined) return null;
  return (
    <SpeakerCard
      {...last}
      speaker={speakers[who]}
      before={says.slice(0, -1)}
      voice={now.voice}
      isInEnglish={isInEnglish}
      isFirstOfVisit
      isHushed={isHushed}
      isSilentAtFirst={isSilentAtFirst}
      pointsTo={who === "ploy" ? 0.82 : 0.5}
      reveals="writing"
      isSmall={isSmall}
      onHeard={(end) => {
        now.onHeard();
        onHeard?.(end);
      }}
    />
  );
}

export interface YouSaidProps {
  said: readonly VisitLine[];
  /** The voice says it as soon as it stands there. */
  isSaidFirst?: boolean;
}

/** What the Learner has just said, small under the card of the other one. */
export function YouSaid({ said, isSaidFirst }: YouSaidProps) {
  return (
    <ul aria-label="You" className="flex flex-col items-end gap-1 pb-2">
      {said.map((one) => (
        <li key={one.line.thai}>
          <SaidBefore said={one} isSaidFirst={isSaidFirst} />
        </li>
      ))}
    </ul>
  );
}

interface SaidBeforeProps {
  said: VisitLine;
  isSaidFirst: boolean | undefined;
}

function SaidBefore({ said, isSaidFirst }: SaidBeforeProps) {
  const { voice } = useVisitNow();
  const { isPlaying, toggle, ride } = useVisitLine(said, { isSaidFirst });
  return (
    <div className="flex items-center gap-3">
      <TalkWords line={said.line} ride={ride} largest={22} isAsWideAsItself />
      {!voice.isOff && <LinePlay isPlaying={isPlaying} onPress={toggle} surface="ground" />}
    </div>
  );
}

const speakers = {
  ploy: { name: "Ploy", picture: "profiles/ploy" },
  woman: { name: "A woman with keys", picture: "profiles/landlady" },
} as const satisfies Record<VisitCardProps["who"], Speaker>;
