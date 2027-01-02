import { useState, type ReactNode } from "react";
import type { SayEvent } from "../daily-talk/hold-to-say.tsx";
import { LetterNote } from "../daily-talk/letter-note.tsx";
import { TalkFoot, type TurnFootEvent } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { VoiceDots } from "../daily-talk/voice-dots.tsx";
import { useAfter } from "../daily-talk/use-after.ts";
import { useLowPhone } from "../talk-page/use-media.ts";
import { AnswerCards } from "./answer-cards.tsx";
import { WordLink } from "./plain-screen.tsx";
import { VisitCard, type VisitCardProps } from "./visit-card.tsx";
import { inOneBreath, type VisitLine } from "./visit-lines.ts";
import { useVisitNow } from "./visit-now.ts";
import type { HelpTaken } from "./visit-run.ts";
import { WordsThatSound } from "./words-that-sound.tsx";

interface SpokenTurnProps {
  /** What was just said to the Learner. */
  card?: Pick<VisitCardProps, "who" | "says" | "isInEnglish" | "isSilentAtFirst">;
  /** What they said before. */
  before?: ReactNode;
  over?: ReactNode;
  /** The large words: the English of the line, or what to do. */
  asks: string;
  /** The English is there from the start, so the first help is the whole line. */
  showsMeaning: boolean;
  note?: ReactNode;
  /** What the Learner says, one or two sentences in one breath. */
  says: readonly VisitLine[];
}

export interface TalkTurnProps extends SpokenTurnProps {
  /** Lines that do not fit, for somebody who taps what they would say. Beside a single line only the first one stands there. */
  others: readonly VisitLine[];
  /** Takes the place of `before`, because the answers need the room. */
  shortBefore?: ReactNode;
}

/** The Learner's turn in the talk, from memory. Help has two steps: the English, and then the whole line. */
export function TalkTurn({ others, shortBefore, ...turn }: TalkTurnProps) {
  const { speaking } = useVisitNow();
  return speaking === "aloud" ? (
    <SpokenTurn {...turn} />
  ) : (
    <TappedTurn {...turn} others={others} shortBefore={shortBefore} />
  );
}

function SpokenTurn({ card, before, over, asks, showsMeaning, note, says }: SpokenTurnProps) {
  const { voice, lettersTold, send, onCanTalk } = useVisitNow();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [wasTooShort, setWasTooShort] = useState(false);
  const [help, setHelp] = useState<HelpTaken>("none");
  const [slowerTaps, setSlowerTaps] = useState(0);
  const line = inOneBreath(says);
  if (line === undefined) return null;
  const isWhole = help === "whole";
  const meaning = says.map((one) => one.meaning).join(" ");

  function hear(event: SayEvent): void {
    setIsSpeaking(event.type === "began");
    if (event.type === "tooShort") setWasTooShort(true);
    if (event.type === "said" || event.type === "unsaid") {
      send({ type: "turn", how: event.type, help });
    }
  }

  function act(event: TurnFootEvent): void {
    switch (event.type) {
      case "help":
        setHelp(help === "meaning" || showsMeaning ? "whole" : "meaning");
        return;
      case "slower":
        setSlowerTaps((taps) => taps + 1);
        return;
      case "canTalk":
        onCanTalk(event.canTalk);
        return;
      case "done":
        return;
      default:
        hear(event);
    }
  }

  return (
    <>
      <TalkGround screen={help} card={card && <VisitCard {...card} isHushed={isSpeaking} />}>
        {before}
        <div role={help === "none" ? undefined : "status"}>
          <GroundText
            over={help === "meaning" ? (over ?? asks) : over}
            size={showsMeaning || help !== "none" ? "line" : "question"}
          >
            {help === "none" ? asks : meaning}
          </GroundText>
        </div>
        {isWhole &&
          says.map((one, index) => (
            <HelpLine
              key={one.line.thai}
              said={one}
              isSaidFirst={index === 0 && !isSpeaking}
              slowerTaps={index === 0 ? slowerTaps : 0}
              largest={says.length > 1 ? 30 : 40}
            />
          ))}
        {note !== undefined && help === "none" && (
          <div className="text-ui-lead text-balance text-muted-foreground">{note}</div>
        )}
        <VoiceDots
          line={line}
          phase={isSpeaking ? "speaking" : wasTooShort ? "tooShort" : "ready"}
          voice={voice}
        />
        {isWhole && <LetterNote line={line} told={lettersTold} />}
      </TalkGround>
      <TalkFoot
        form="turn"
        line={line}
        speaking="aloud"
        help={isWhole ? "slower" : "help"}
        wasTooShort={wasTooShort}
        hasHint
        clock={voice.clock}
        onEvent={act}
      />
    </>
  );
}

interface HelpLineProps {
  said: VisitLine;
  isSaidFirst: boolean;
  slowerTaps: number;
  largest: number;
}

function HelpLine({ said, isSaidFirst, slowerTaps, largest }: HelpLineProps) {
  return (
    <WordsThatSound
      key={slowerTaps}
      said={said}
      isSaidFirst={isSaidFirst}
      isSlow={slowerTaps > 0}
      largest={largest}
      hasMeanings
    />
  );
}

/** For "I can't talk here": the Learner taps the lines that they would say, in their order. */
function TappedTurn({
  card,
  over,
  asks,
  showsMeaning,
  note,
  says,
  others,
  shortBefore,
}: TalkTurnProps) {
  const { voice, speaking, send, onCanTalk } = useVisitNow();
  const isLow = useLowPhone();
  const [tapped, setTapped] = useState<readonly string[]>([]);
  const [hasMissed, setHasMissed] = useState(false);
  const [missed, setMissed] = useState<string>();
  const isDone = tapped.length === says.length;
  const beside = says.length === 1 ? others.slice(0, 1) : others;
  const all = [...beside, ...says].toSorted((one, other) => compare(idOf(one), idOf(other)));

  useAfter(voice.clock, isDone ? timeToSee : undefined, () => {
    send({ type: "turn", how: hasMissed ? "wrong" : "right", help: "none" });
  });

  function choose(id: string): void {
    const next = says[tapped.length];
    if (next === undefined) return;
    if (idOf(next) === id) {
      setTapped([...tapped, id]);
      setMissed(undefined);
    } else if (!tapped.includes(id)) {
      setHasMissed(true);
      setMissed(id);
    }
  }

  return (
    <>
      <TalkGround screen="tapped" card={card && <VisitCard {...card} isSmall />}>
        {shortBefore}
        <GroundText over={over} size={showsMeaning ? "line" : "question"}>
          {asks}
        </GroundText>
        <div
          role={missed === undefined ? undefined : "status"}
          className="text-ui-lead text-balance text-muted-foreground"
        >
          {missed !== undefined
            ? `That one is “${all.find((one) => idOf(one) === missed)?.meaning}” ${hint(tapped.length)}`
            : (note ??
              (says.length > 1 ? "Tap your two lines, in the right order." : "Tap your answer."))}
        </div>
        <AnswerCards
          stands="below"
          largest={isLow ? 20 : 24}
          onChoose={choose}
          cards={all.map((one) => ({
            id: idOf(one),
            line: one.line,
            isTapped: idOf(one) === missed,
            place: tapped.includes(idOf(one)) ? tapped.indexOf(idOf(one)) + 1 : undefined,
          }))}
        />
      </TalkGround>
      <div className="flex min-h-16 shrink-0 items-start justify-center compact:min-h-14 compact:pb-2 pb-[max(16px,env(safe-area-inset-bottom,0px))] lg:mx-auto lg:w-full lg:max-w-125">
        {speaking === "quietly" && (
          <WordLink onPress={() => onCanTalk(true)}>I can talk now</WordLink>
        )}
      </div>
    </>
  );
}

function idOf({ line }: VisitLine): string {
  return line.thai;
}

function hint(tapped: number): string {
  return tapped === 0 ? "What do you say first?" : "What comes next?";
}

function compare(one: string, other: string): number {
  return one === other ? 0 : one < other ? -1 : 1;
}

const timeToSee = 700;
