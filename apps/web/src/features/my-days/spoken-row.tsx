import type { WordLine } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { NoSound } from "../daily-talk/no-sound.tsx";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { useLineVoice } from "../daily-talk/use-line-voice.ts";
import type { PlaysInTurn } from "./use-plays-in-turn.ts";

export interface SpokenRowProps {
  /** Who says it, or who said it when. */
  over: string;
  english: string;
  line: WordLine;
  voice: TalkVoice;
  /** The Learner stands on the ground at the right, and somebody else in a white card. `list` goes from edge to edge. */
  side: "learner" | "other" | "list";
  plays: PlaysInTurn;
  /** Its place among those that play in turn. */
  place: number;
}

/** One recorded line with its English, its sounds and Play. It is its turn when it sounds, and then the next one's. */
export function SpokenRow(props: SpokenRowProps) {
  const { plays, place } = props;
  return plays.now === place ? <SoundingRow {...props} /> : <Row {...props} isPlaying={false} />;
}

function SoundingRow(props: SpokenRowProps) {
  const { line, voice, plays, place } = props;
  const row = useRef<HTMLDivElement>(null);
  const [first] = useState(() => [{ line, speed: "usual" } as const]);
  const { ride, hasFailed } = useLineVoice({
    line,
    voice,
    first,
    isHushed: false,
    onOver: () => plays.over(place),
  });
  useEffect(() => void row.current?.scrollIntoView({ block: "nearest" }), []);
  return (
    <div ref={row} className="scroll-my-24">
      <Row {...props} isPlaying ride={ride} hasFailed={hasFailed} />
    </div>
  );
}

interface RowProps extends SpokenRowProps {
  isPlaying: boolean;
  ride?: BallRide;
  hasFailed?: boolean;
}

function Row({ over, english, line, side, plays, place, isPlaying, ride, hasFailed }: RowProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const url = line.clip?.url;
  useEffect(() => {
    if (url !== undefined) void audio.load(url);
  }, [audio, url]);
  return (
    <div
      role="group"
      aria-label={english}
      data-slot="spoken-row"
      className={cn("flex min-h-14 items-center gap-3", sides[side])}
    >
      <LinePlay
        isPlaying={isPlaying}
        onPress={() => plays.toggle(place)}
        surface={side === "other" ? "card" : "ground"}
      />
      <div className="min-w-0 flex-1">
        <p className="text-ui-sm text-pretty text-muted-foreground">{over}</p>
        <p className={cn("text-ui-lead text-pretty", side !== "other" && "font-medium")}>
          {english}
        </p>
        <div className="pt-1">
          <TalkWords line={line} largest={21} least={16} {...(ride && { ride })} />
        </div>
        {hasFailed === true && <NoSound />}
      </div>
    </div>
  );
}

const sides = {
  learner: "py-1.5 pl-10",
  other:
    "my-1 mr-7 rounded-[22px] bg-card py-2.5 pr-3.5 pl-2 text-card-foreground [--background:var(--card)] forced-colors:border",
  list: "border-t border-border py-3.5",
} as const;
