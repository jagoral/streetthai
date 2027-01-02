import { useState } from "react";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { useLineVoice } from "../daily-talk/use-line-voice.ts";
import { useAfter } from "../daily-talk/use-after.ts";
import { useVisitNow } from "./visit-now.ts";

export interface FindSoundProps {
  onBack: (how: "hears" | "reads") => void;
}

/** For somebody who heard nothing: a word that repeats until they have found their sound, or go on without it. */
export function FindSound({ onBack }: FindSoundProps) {
  const { visit, lines, voice: kept } = useVisitNow();
  const voice = { ...kept, isOff: false };
  const { line } = lines.soup(visit.soup ?? "spicy", "female");
  const [repeats, setRepeats] = useState(false);
  const { isPlaying, say, stop } = useLineVoice({
    line,
    voice,
    first: [],
    isHushed: false,
    onOver: () => {},
  });
  useAfter(voice.clock, repeats && !isPlaying ? betweenWords : undefined, () =>
    say([{ line, speed: "usual" }]),
  );

  function toggle(): void {
    setRepeats(!repeats);
    if (repeats) stop();
    else say([{ line, speed: "usual" }]);
  }

  return (
    <>
      <TalkGround>
        <GroundText size="question">Let's find your sound.</GroundText>
        <p className="text-ui-lead text-balance text-muted-foreground">
          Tap, and the word repeats until you tap again.
        </p>
        <div className="flex justify-center py-4 *:scale-150">
          <LinePlay isPlaying={repeats} onPress={toggle} surface="ground" />
        </div>
        <ul className="divide-y divide-border rounded-[26px] bg-card px-4.5 text-ui-lead text-card-foreground *:py-3.5">
          <li>Turn the volume up.</li>
          <li>Switch off silent mode. On an iPhone it is the switch or button on the side.</li>
          <li>Connect your earphones, or switch them off.</li>
        </ul>
      </TalkGround>
      <TalkFoot
        form="step"
        go="I hear it now"
        other="Go on without sound"
        onEvent={({ type }) => onBack(type === "go" ? "hears" : "reads")}
      />
    </>
  );
}

const betweenWords = 1200;
