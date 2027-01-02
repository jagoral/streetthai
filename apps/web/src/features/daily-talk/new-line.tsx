import type { LineWord, WordLine } from "@streetthai/content";
import type { PicturedWord } from "@streetthai/content/word-pictures";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils.ts";
import { LinePictureView } from "../acts/line-picture.tsx";
import { useLinePicture, type MovedPictures } from "../acts/use-line-picture.ts";
import type { WordRow } from "./fit-words.ts";
import { NoSound } from "./no-sound.tsx";
import { QuietButton } from "./quiet-button.tsx";
import { GroundText } from "./talk-screen.tsx";
import type { TalkVoice } from "./talk-voice.ts";
import { firstWordsHeight, TalkWords } from "./talk-words.tsx";
import { useAfter } from "./use-after.ts";
import { useLineVoice, type LineEnd, type Saying } from "./use-line-voice.ts";
import { useSpokenParts } from "./use-spoken-parts.ts";

export type NewLineEvent =
  /** The voice has said what it had to say, or could not. */
  | ({ readonly type: "heard" } & LineEnd)
  /** "Change" beside a line that the Learner chose. */
  | { readonly type: "change" };

export interface NewLineProps {
  line: WordLine;
  meaning: string;
  /** The sentence before it, such as "Listen first, then tell Ploy:". */
  over: ReactNode;
  voice: TalkVoice;
  /**
   * `grows` is for a new line: the voice says it slowly while each word comes, and then once as people say it. `stands`
   * is for a line that the Learner asked help for: it is all there, and the voice says it once.
   */
  comes: "grows" | "stands";
  /**
   * The word with which a line that grows begins. It stands there large and alone with its Moving Picture, and then the
   * line grows around it. Speaking, "Slower" or the sound that goes off brings the line at once.
   */
  first?: PicturedWord | undefined;
  /** What has moved by itself in this visit already. */
  moved?: MovedPictures;
  /** True while the Learner speaks. The voice then stops at once, and the line stays. */
  isHushed: boolean;
  /** Another number says the whole line once more, slowly, as "Slower" in the foot asks for. */
  slowerTaps?: number;
  /** Where the sense breaks a long line: the places of the words of each row. */
  rows?: readonly WordRow[] | undefined;
  /** Puts "Change" beside it, for a line that the Learner chose. */
  canChange?: boolean;
  onEvent?: (event: NewLineEvent) => void;
  /** Whether the word with which it begins stands there alone, and the line is still to come. */
  onAlone?: (isAlone: boolean) => void;
}

/**
 * A line of the Learner that stands there while they say it. A tap on a word plays that word. Put a `VoiceDots` under
 * it, which counts the time and says what to do.
 */
export function NewLine(props: NewLineProps) {
  return <OpenLine key={props.line.clip?.url ?? props.line.thai} {...props} />;
}

function OpenLine({
  line,
  meaning,
  over,
  voice,
  comes,
  first: pictured,
  moved,
  isHushed,
  slowerTaps = 0,
  rows,
  canChange = false,
  onEvent = ignore,
  onAlone = ignore,
}: NewLineProps) {
  const [first] = useState<readonly Saying[]>(() => [
    ...(comes === "grows" ? [{ line, speed: "slow" } as const] : []),
    { line, speed: "usual" },
  ]);
  const canBeAlone = comes === "grows" && !voice.isOff && line.clip?.timing !== undefined;
  const opening = canBeAlone ? pictured : undefined;
  const [stage, setStage] = useState<Stage>(opening === undefined ? "line" : "opens");
  if (stage !== "line" && (isHushed || voice.isOff)) setStage("line");
  const isAlone = stage !== "line";
  const tellAlone = useEffectEvent(() => onAlone(isAlone));
  useLayoutEffect(() => {
    tellAlone();
  }, [isAlone]);
  const said = useLineVoice({
    line,
    voice,
    first,
    isHushed,
    isWaiting: isAlone,
    onOver: (end) => onEvent({ type: "heard", ...end }),
  });
  const parts = useSpokenParts(voice);
  const { stop } = parts;
  const [ownMoved] = useState(() => new Set<string>());
  const picture = useLinePicture({
    word: pictured,
    motion: voice.clock,
    syllable: undefined,
    moved: moved ?? ownMoved,
  });
  const lastTaps = useRef(slowerTaps);

  useAfter(voice.clock, stage === "opens" ? timeToLook : undefined, () => {
    picture.reach();
    sayFirst();
  });
  useAfter(voice.clock, stage === "said" ? timeForWord : undefined, () => setStage("line"));

  function sayFirst() {
    if (pictured === undefined) return;
    setStage("word");
    parts.say([{ line, from: pictured.from, to: pictured.to }], () =>
      setStage((now) => (now === "word" ? "said" : now)),
    );
  }

  const onSlower = useEffectEvent(() => {
    stop();
    if (isAlone) setStage("line");
    else said.say([{ line, speed: "slow" }]);
  });
  useEffect(() => {
    if (lastTaps.current === slowerTaps) return;
    lastTaps.current = slowerTaps;
    onSlower();
  }, [slowerTaps]);

  useEffect(() => {
    if (isHushed) stop();
  }, [isHushed, stop]);

  function play({ from, syllables }: LineWord) {
    if (isAlone) {
      picture.tap(from);
      sayFirst();
      return;
    }
    said.stop();
    parts.say([{ line, from, to: from + syllables.length }]);
  }

  return (
    <>
      <GroundText
        over={over}
        size="line"
        before={isAlone ? "First one word, then the whole line:" : undefined}
        beside={
          canChange && (
            <QuietButton isAnswer onPress={() => onEvent({ type: "change" })} className="shrink-0">
              Change
            </QuietButton>
          )
        }
      >
        {meaning}
      </GroundText>
      <div className="relative" style={opening && { minHeight: firstWordsHeight }}>
        <TalkWords
          line={line}
          ride={said.ride}
          largest={46}
          rows={rows}
          hasMeanings
          arrived={comes === "grows" ? said.arrived : line.syllables.length}
          first={opening && { from: opening.from, to: opening.to, isAlone }}
          sounding={parts.sounding?.from}
          onWord={play}
        />
        {opening !== undefined && (
          <LinePictureView
            picture={picture}
            word={opening}
            timing={line.clip?.timing}
            className={cn(
              "pointer-events-none absolute top-0 right-0 w-[min(50%,13rem)] transition-opacity duration-160 ease-linear",
              !isAlone && "opacity-0",
            )}
          />
        )}
      </div>
      {said.hasFailed && <NoSound />}
    </>
  );
}

/** `opens`: the word and its picture stand there. `word`: it sounds. `said`: it has sounded. */
type Stage = "opens" | "word" | "said" | "line";

const timeToLook = 300;
const timeForWord = 1150;

function ignore(): void {}
