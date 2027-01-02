import { lineWords } from "@streetthai/content";
import { useState, type ReactNode } from "react";
import type { SayEvent } from "../daily-talk/hold-to-say.tsx";
import { LetterNote } from "../daily-talk/letter-note.tsx";
import { NewLine } from "../daily-talk/new-line.tsx";
import { TalkFoot, type TurnFootEvent } from "../daily-talk/talk-foot.tsx";
import { TalkGround } from "../daily-talk/talk-screen.tsx";
import { VoiceDots } from "../daily-talk/voice-dots.tsx";
import { useAfter } from "../daily-talk/use-after.ts";
import { WordLink } from "./plain-screen.tsx";
import type { VisitLine } from "./visit-lines.ts";
import { useVisitNow } from "./visit-now.ts";
import type { VisitEvent } from "./visit-run.ts";

export interface NewWordsProps {
  said: VisitLine;
  over: ReactNode;
  /** What is new in the line, under it. */
  note: ReactNode;
  /** Stands after the turn, while the page waits. */
  after?: ReactNode;
  /** Waits for "Once more" or "Go on" after the turn. In a talk it goes on by itself. */
  waits: boolean;
  /** "Not kâ? Change it" */
  change?: { readonly words: string; readonly onPress: () => void };
}

/** A line that the Learner says for the first time: it grows, they say it, and the voice says it after them. */
export function NewWords({ said, over, note, after, waits, change }: NewWordsProps) {
  const { voice, speaking, lettersTold, send, onCanTalk, onHeard } = useVisitNow();
  const { line, meaning } = said;
  const [phase, setPhase] = useState<"ready" | "speaking" | "heard" | "over">("ready");
  const [wasTooShort, setWasTooShort] = useState(false);
  const [slowerTaps, setSlowerTaps] = useState(0);
  const [turn, setTurn] = useState<VisitEvent>();
  const isOver = phase === "heard" || phase === "over";

  useAfter(voice.clock, phase === "over" && !waits ? pauseAfterVoice : undefined, () => {
    if (turn !== undefined) send(turn);
  });

  function finish(how: "said" | "unsaid" | "right"): void {
    const done: VisitEvent = { type: "turn", how, help: "none" };
    setTurn(done);
    setPhase("heard");
    if (waits) send(done);
  }

  function hear(event: SayEvent): void {
    setPhase(event.type === "began" ? "speaking" : "ready");
    if (event.type === "tooShort") setWasTooShort(true);
    if (event.type === "said" || event.type === "unsaid") finish(event.type);
  }

  function act(event: TurnFootEvent): void {
    switch (event.type) {
      case "help":
        return;
      case "slower":
        setSlowerTaps((taps) => taps + 1);
        return;
      case "done":
        finish(speaking === "never" ? "right" : "unsaid");
        return;
      case "canTalk":
        onCanTalk(event.canTalk);
        return;
      default:
        hear(event);
    }
  }

  function onceMore(): void {
    setPhase("ready");
    setWasTooShort(false);
  }

  return (
    <>
      <TalkGround>
        <NewLine
          line={line}
          meaning={meaning}
          over={over}
          voice={voice}
          comes="grows"
          isHushed={phase === "speaking" || isOver}
          slowerTaps={slowerTaps}
          onEvent={(event) => event.type === "heard" && onHeard()}
        />
        <div role={phase === "over" ? "status" : undefined} className="text-ui-lead text-balance">
          {phase === "over" && waits
            ? (after ?? "That was the voice again. Say it once more with it, or go on.")
            : note}
        </div>
        <VoiceDots
          line={line}
          phase={
            isOver
              ? "heard"
              : phase === "speaking"
                ? phase
                : wasTooShort
                  ? "tooShort"
                  : speaking === "quietly"
                    ? "quietly"
                    : "ready"
          }
          voice={voice}
          onHeard={() => setPhase("over")}
        >
          {change !== undefined && (
            <WordLink onPress={change.onPress} className="-ml-2">
              {change.words}
            </WordLink>
          )}
        </VoiceDots>
        <LetterNote line={line} told={lettersTold} />
      </TalkGround>
      {isOver && waits ? (
        <TalkFoot
          form="step"
          go="Go on"
          other="Once more"
          onEvent={({ type }) => (type === "go" ? send({ type: "go" }) : onceMore())}
        />
      ) : (
        <TalkFoot
          form="turn"
          line={line}
          speaking={speaking}
          help="slower"
          wasTooShort={wasTooShort}
          isOver={isOver}
          hasHint
          clock={voice.clock}
          onEvent={act}
        />
      )}
    </>
  );
}

/** The one thing that the first turn needs. The button says "hold or tap", and while they speak the page says how to end. */
export function HowToSpeak() {
  return <>Now you. Hold the button while you speak.</>;
}

/** Once they have spoken, and may wonder who heard it. */
export function WhoHeard() {
  return <>This app never listens: only your room heard you. Say it once more, or go on.</>;
}

/** The last word of a line, which is the polite one. */
export function politeWordOf({ line }: VisitLine) {
  return lineWords(line).find(({ isParticle }) => isParticle);
}

/** Waits until somebody has read what came of their answer. */
export function useGoOnAfter(ms: number | undefined): void {
  const { voice, send } = useVisitNow();
  useAfter(voice.clock, ms, () => send({ type: "go" }));
}

const pauseAfterVoice = 350;
