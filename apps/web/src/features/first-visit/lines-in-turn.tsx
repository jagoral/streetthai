import { useState } from "react";
import { cn } from "../../lib/utils.ts";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { useLineVoice } from "../daily-talk/use-line-voice.ts";
import type { VisitLine } from "./visit-lines.ts";
import { useVisitNow } from "./visit-now.ts";

/** What one person says in one go. */
export interface SaidInTalk {
  readonly by: "you" | "ploy";
  readonly said: readonly [VisitLine, ...VisitLine[]];
}

export interface LinesInTurnProps {
  lines: readonly SaidInTalk[];
  /** Says all of them one after another as soon as they stand there. */
  saysAllFirst?: boolean;
  /** Another number says all of them once more. */
  allTaps?: number;
}

/** A talk as it was said. Each line says itself, or all of them do, one after another. */
export function LinesInTurn({ lines, saysAllFirst = false, allTaps = 0 }: LinesInTurnProps) {
  const { voice } = useVisitNow();
  const [taps, setTaps] = useState(allTaps);
  const [now, setNow] = useState<Now>({
    place: saysAllFirst && !voice.isOff ? 0 : undefined,
    goesOn: saysAllFirst,
  });
  if (taps !== allTaps) {
    setTaps(allTaps);
    setNow({ place: 0, goesOn: true });
  }
  return (
    <ol data-slot="lines-in-turn" className="flex flex-col gap-2">
      {lines.map((one, place) => {
        const toggle = () => setNow(now.place === place ? nobody : { place, goesOn: false });
        return (
          <li key={place} className={cn("flex", one.by === "you" && "justify-end")}>
            {now.place === place ? (
              <SoundingRow
                {...one}
                onPress={toggle}
                onOver={() =>
                  setNow((before) =>
                    before.place !== place
                      ? before
                      : before.goesOn && place + 1 < lines.length
                        ? { place: place + 1, goesOn: true }
                        : nobody,
                  )
                }
              />
            ) : (
              <Row {...one} onPress={toggle} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

interface Now {
  readonly place?: number | undefined;
  readonly goesOn: boolean;
}

const nobody: Now = { goesOn: false };

interface SoundingRowProps extends SaidInTalk {
  onPress: () => void;
  onOver: () => void;
}

function SoundingRow({ onOver, ...row }: SoundingRowProps) {
  const { voice } = useVisitNow();
  const { said } = row;
  const { line } = said.at(-1) ?? said[0];
  const [first] = useState(() => said.map((one) => ({ line: one.line, speed: "usual" }) as const));
  useLineVoice({ line, voice, first, isHushed: false, onOver });
  return <Row {...row} isPlaying />;
}

interface RowProps extends SaidInTalk {
  onPress: () => void;
  isPlaying?: boolean;
}

function Row({ by, said, onPress, isPlaying = false }: RowProps) {
  const { voice } = useVisitNow();
  const isYours = by === "you";
  return (
    <div
      role="group"
      aria-label={isYours ? "You" : "Ploy"}
      className={cn(
        "flex max-w-[92%] items-center gap-3 rounded-[22px] py-2 pr-2 pl-4 [--background:transparent]",
        isYours ? "bg-secondary/70 text-secondary-foreground" : "bg-card text-card-foreground",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-x-3">
          {said.map(({ line }) => (
            <p key={line.thai} className="font-sound text-[1.25rem]/[1.35] font-semibold">
              <span lang="th" className="sr-only">
                {line.thai}
              </span>
              <span aria-hidden="true" className="flex flex-wrap gap-x-1.5">
                <SpelledLine syllables={line.syllables} />
              </span>
            </p>
          ))}
        </div>
        <p className="text-ui-note">{said.map(({ meaning }) => meaning).join(" ")}</p>
      </div>
      {!voice.isOff && (
        <LinePlay isPlaying={isPlaying} onPress={onPress} surface={isYours ? "ground" : "card"} />
      )}
    </div>
  );
}
