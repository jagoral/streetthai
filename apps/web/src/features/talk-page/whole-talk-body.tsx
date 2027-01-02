import type { LineOfTalk } from "@streetthai/talk";
import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { NoSound } from "../daily-talk/no-sound.tsx";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { useLineVoice } from "../daily-talk/use-line-voice.ts";
import { lineOf, useTalkNow } from "./talk-now.ts";

export interface WholeTalkBodyProps {
  /** Which Big Talk, by its id. */
  talkId: string;
  title: string;
  onBack: () => void;
}

/** The whole talk once more, one line after the other. In their own lines the Learner can tap a word that they missed. */
export function WholeTalkBody({ talkId, title, onBack }: WholeTalkBodyProps) {
  const { talk, voice } = useTalkNow();
  const [lines] = useState(() => talk.whole(talkId));
  const [now, setNow] = useState(voice.isOff ? lines.length : 0);
  const [missed, setMissed] = useState<ReadonlySet<number>>(new Set());

  function miss(place: number, { clip }: LineOfTalk) {
    if (!missed.has(place)) talk.missIn(clip.line);
    setMissed(new Set([...missed, place]));
    setNow(place);
  }

  return (
    <>
      <TalkGround screen="whole">
        <GroundText over="Tap a word that you missed." size="question">
          {`${title}.`}
        </GroundText>
        <ol className="flex flex-col gap-2">
          {lines.map((said, place) => (
            <li key={`${place}-${said.clip.line}`}>
              <LineInTalk
                said={said}
                isNow={place === now}
                isMissed={missed.has(place)}
                onMiss={() => miss(place, said)}
                onOver={() => setNow((before) => (before === place ? place + 1 : before))}
                onPlay={() => setNow(place)}
              />
            </li>
          ))}
        </ol>
      </TalkGround>
      <TalkFoot form="step" go="Go on" onEvent={onBack} />
    </>
  );
}

interface LineInTalkProps {
  said: LineOfTalk;
  isNow: boolean;
  /** The Learner tapped a word of it that they missed. */
  isMissed: boolean;
  onMiss: () => void;
  onOver: () => void;
  onPlay: () => void;
}

function LineInTalk({ isNow, onOver, onPlay, ...line }: LineInTalkProps) {
  return isNow ? (
    <SoundingLine {...line} onOver={onOver} />
  ) : (
    <LineRow {...line} isPlaying={false} onPlay={onPlay} />
  );
}

type SoundingLineProps = Omit<LineInTalkProps, "isNow" | "onPlay">;

function SoundingLine({ onOver, ...row }: SoundingLineProps) {
  const { said } = row;
  const { talk, voice, onHeard } = useTalkNow();
  const { line } = lineOf(talk, said.clip);
  const place = useRef<HTMLDivElement>(null);
  const [first] = useState(() => [{ line, speed: "usual" } as const]);
  const { ride, hasFailed, stop } = useLineVoice({
    line,
    voice,
    first,
    isHushed: false,
    onOver: (end) => {
      onHeard(end);
      onOver();
    },
  });
  useEffect(() => {
    place.current?.scrollIntoView({ block: "center" });
  }, []);
  return (
    <div ref={place}>
      <LineRow {...row} isPlaying ride={ride} hasFailed={hasFailed} onPlay={stop} />
    </div>
  );
}

interface LineRowProps extends Pick<LineInTalkProps, "said" | "isMissed" | "onMiss" | "onPlay"> {
  isPlaying: boolean;
  ride?: ReturnType<typeof useLineVoice>["ride"];
  hasFailed?: boolean;
}

function LineRow({
  said: { clip, by },
  isMissed,
  onMiss,
  isPlaying,
  ride,
  hasFailed = false,
  onPlay,
}: LineRowProps) {
  const { talk, voice } = useTalkNow();
  const { line, meaning } = lineOf(talk, clip);
  const isOwn = by === undefined;

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-[22px] py-2",
        isOwn ? "px-1" : "-mx-2 bg-card px-3 text-card-foreground [--background:var(--card)]",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="pb-1 text-ui-note text-muted-foreground">{isOwn ? "You" : by.name}</p>
        <TalkWords
          line={line}
          largest={30}
          least={19}
          {...(ride && { ride })}
          onWord={isOwn ? onMiss : undefined}
        />
        <p className="text-ui-lead">{meaning}</p>
        {isMissed && (
          <p role="status" className="text-ui-note text-muted-foreground">
            This line comes back soon.
          </p>
        )}
        {hasFailed && <NoSound />}
      </div>
      {!voice.isOff && (
        <LinePlay isPlaying={isPlaying} onPress={onPlay} surface={isOwn ? "ground" : "card"} />
      )}
    </div>
  );
}
