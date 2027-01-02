import type { WordLine } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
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
export function SpokenRow({ over, english, line, voice, side, plays, place }: SpokenRowProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const row = useRef<HTMLDivElement>(null);
  const isPlaying = plays.now === place;
  const url = line.clip?.url;
  useEffect(() => {
    if (url !== undefined) void audio.load(url);
  }, [audio, url]);
  useEffect(() => {
    if (isPlaying) void row.current?.scrollIntoView({ block: "nearest" });
  }, [isPlaying]);
  return (
    <div
      ref={row}
      role="group"
      aria-label={english}
      data-slot="spoken-row"
      className={cn("flex min-h-14 scroll-my-24 items-center gap-3", sides[side])}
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
          {isPlaying ? (
            <SoundingWords line={line} voice={voice} plays={plays} place={place} />
          ) : (
            <TalkWords line={line} {...sizes} />
          )}
        </div>
        {plays.silent === place && <NoSound />}
      </div>
    </div>
  );
}

/** The words of the line that sounds, with the ball over them. */
function SoundingWords({
  line,
  voice,
  plays,
  place,
}: Pick<SpokenRowProps, "line" | "voice" | "plays" | "place">) {
  const [first] = useState(() => [{ line, speed: "usual" } as const]);
  const { ride } = useLineVoice({
    line,
    voice,
    first,
    isHushed: false,
    onOver: (end) => plays.over(place, end),
    onInterrupted: plays.stop,
  });
  return <TalkWords line={line} ride={ride} {...sizes} />;
}

const sizes = { largest: 21, least: 16 } as const;

const sides = {
  learner: "py-1.5 pl-10",
  other:
    "my-1 mr-7 rounded-[22px] bg-card py-2.5 pr-3.5 pl-2 text-card-foreground [--background:var(--card)] forced-colors:border",
  list: "border-t border-border py-3.5",
} as const;
