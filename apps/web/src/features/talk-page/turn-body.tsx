import { useLowPhone } from "./use-media.ts";
import { lineWords, type Voice, type WordLine } from "@streetthai/content";
import type { ChoiceOption, Clip, LineMoment, Move, MomentOf } from "@streetthai/talk";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils.ts";
import { LinePictureView } from "../acts/line-picture.tsx";
import { useLinePicture } from "../acts/use-line-picture.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { SayEvent } from "../daily-talk/hold-to-say.tsx";
import { lineOfWords } from "../daily-talk/line-part.ts";
import { LetterNote } from "../daily-talk/letter-note.tsx";
import { NewLine } from "../daily-talk/new-line.tsx";
import { QuietButton } from "../daily-talk/quiet-button.tsx";
import { answerEdge, heardType } from "../daily-talk/talk-classes.ts";
import { TalkFoot, type TurnFootEvent } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround, ThaiWord } from "../daily-talk/talk-screen.tsx";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";
import { useSpokenParts } from "../daily-talk/use-spoken-parts.ts";
import { VoiceDots, type TurnPhase } from "../daily-talk/voice-dots.tsx";
import { wordsOfOption } from "./choice-body.tsx";
import { hasCard, HeardCard } from "./heard-card.tsx";
import { LinesToChoose } from "./lines-to-choose.tsx";
import type { StoryNow } from "./scenes.ts";
import { rowsOfLines } from "./stage-directions.ts";
import { lineOf, useTalkNow } from "./talk-now.ts";
import { timeToSee } from "./use-own-press.ts";
import { noEars, startingLarge } from "../daily-talk/talk-text.ts";
import { sentencesOf, withAsked } from "./turn-words.ts";
import { useAfter } from "../daily-talk/use-after.ts";

export type Turn = MomentOf<"grow" | "say-after" | "speak">;

export interface TurnBodyProps {
  turn: Turn;
  /** What came of the turn. The voice says the line on the same screen, and then the talk goes on by itself. */
  after: LineMoment | undefined;
}

/** The Learner's turn: what they heard, what they say, and the button. */
export function TurnBody({ turn, after }: TurnBodyProps) {
  return turn.kind === "say-after" && turn.clip === undefined ? (
    <OwnWordTurn turn={turn} words={turn.ownWord ?? ""} />
  ) : (
    <LineTurn turn={turn} after={after} />
  );
}

function LineTurn({ turn, after }: TurnBodyProps) {
  const {
    talk,
    voice,
    lettersTold,
    story,
    speaking,
    onCanTalk,
    send,
    onHeard,
    actingOf,
    picturedIn,
    moved,
  } = useTalkNow();
  const isLow = useLowPhone();
  const clip = clipOf(turn, talk.voice);
  const { line, meaning } = lineOf(talk, clip, turn.means);
  const [phase, setPhase] = useState<"ready" | "speaking">("ready");
  const [waiting, setWaiting] = useState<Move>();
  const [end, setEnd] = useState<LineEnd>();
  const [isCardOver, setIsCardOver] = useState(!hasCard(turn.told));
  const [slowerTaps, setSlowerTaps] = useState(0);
  const [isOneWord, setIsOneWord] = useState(false);
  const missed = turn.kind === "say-after" ? turn.missedWord : undefined;
  const helped = turn.kind === "speak" ? turn.helped : "none";
  const isSpeaking = phase === "speaking";
  const isOver = after !== undefined || waiting !== undefined;
  const standsThere =
    turn.kind === "speak"
      ? helped === "whole" || helped === "read"
      : missed === undefined && isCardOver;

  const syllables = line.syllables.length;
  const hasSounded = end !== undefined && !end.hasFailed && !voice.isOff;
  const pause = hasSounded ? pauseAfterVoice : Math.max(1500, syllables * 300);
  const next = waiting ?? after?.goOn;
  const acting = actingOf(clip.line, line);
  const ownPicture = acting === undefined ? picturedIn(clip.line, line) : undefined;
  const pictured = isOver && missed === undefined ? ownPicture : undefined;
  const [syllable, setSyllable] = useState<number>();
  const [isLate, setIsLate] = useState(false);
  const picture = useLinePicture({
    word: isLate ? undefined : ownPicture,
    motion: voice.clock,
    syllable,
    moved,
  });
  if (isOver && picture.status === "loading" && !isLate) setIsLate(true);
  const hasPicture = pictured !== undefined && picture.status === "there";
  const foot = useRef<HTMLDivElement>(null);
  const [wait, setWait] = useState(0);
  useLayoutEffect(() => {
    if (end === undefined || !hasPicture || !picture.hasMoved || foot.current === null) return;
    setWait(Math.min(longestWait, Math.max(0, timeLeft(foot.current) - pause)));
  }, [end, hasPicture, pause, picture.hasMoved]);
  const canGoOn = next !== undefined && end !== undefined;
  useAfter(voice.clock, canGoOn ? pause + wait : undefined, () => next && send(next));
  const [isSeen, setIsSeen] = useState(false);
  useAfter(voice.clock, isOver ? timeToSee : undefined, () => setIsSeen(true));
  useTapAnywhere(canGoOn && hasPicture && (hasSounded || isSeen), () => next && send(next));

  const sendWhatWaits = useEffectEvent(() => {
    if (waiting !== undefined) send(waiting);
  });
  useEffect(() => () => sendWhatWaits(), []);

  const letPass = turn.kind === "speak" && !isOver && !isSpeaking ? turn.letPass : undefined;
  useStageKeys({ n: letPass && (() => send(letPass)) });

  function say(move: Move) {
    if (turn.kind === "say-after") setWaiting(move);
    else send(move);
  }

  function hear(event: SayEvent) {
    setPhase(event.type === "began" ? "speaking" : "ready");
    if (event.type === "said") say({ ...turn.said, ms: event.ms });
    else if ("ms" in event) send({ ...turn.said, ms: event.ms });
  }

  function act(event: TurnFootEvent) {
    switch (event.type) {
      case "help":
        if (turn.kind === "speak" && turn.help !== undefined) send(turn.help);
        return;
      case "slower":
        setSlowerTaps((taps) => taps + 1);
        return;
      case "done":
        say(turn.cannotTalk);
        return;
      case "canTalk":
        onCanTalk(event.canTalk);
        return;
      default:
        hear(event);
    }
  }

  function hearCard({ hasFailed }: LineEnd) {
    setIsCardOver(true);
    if (hasFailed && turn.kind === "speak" && turn.cannotHear !== undefined) send(turn.cannotHear);
  }

  const shownPhase: TurnPhase = isOver
    ? "heard"
    : isSpeaking
      ? "speaking"
      : turn.isSecondTry
        ? "tooShort"
        : speaking === "quietly"
          ? "quietly"
          : "ready";
  const words = wordsOf(turn, meaning, line);
  const toChoose = turn.kind === "speak" && speaking !== "aloud" ? turn.toChoose : undefined;
  const either = turn.kind === "speak" && !isOver ? turn.either : undefined;
  const title =
    either === undefined ? (
      <GroundText over={words.over} size={words.isLine ? "line" : "question"}>
        {words.large}
      </GroundText>
    ) : (
      <LinesToTake over={words.over} options={either} onTake={({ press }) => send(press)} />
    );

  const justNod = letPass !== undefined && (
    <QuietButton isAnswer onPress={() => send(letPass)} className="w-fit">
      Just nod
    </QuietButton>
  );
  const dots = (below?: ReactNode) => (
    <VoiceDots
      line={line}
      phase={shownPhase}
      voice={voice}
      missed={missed}
      acting={acting}
      onSyllable={setSyllable}
      onHeard={(heard) => {
        onHeard(heard);
        picture.reach();
        setEnd(heard);
      }}
    >
      {below}
    </VoiceDots>
  );

  return (
    <>
      <p role="status" className="sr-only">
        {helped === "none"
          ? ""
          : (either?.map((option) => wordsOfOption(option, talk)).join(" Or: ") ?? meaning)}
      </p>
      <TalkGround
        screen={`${turn.at}-${helped}`}
        card={
          hasCard(turn.told) && (
            <HeardCard
              at={turn.at}
              told={turn.told}
              isHushed={isSpeaking || isOver}
              isSmall={isLow && toChoose !== undefined}
              onHeard={hearCard}
            />
          )
        }
      >
        {standsThere ? (
          <NewLine
            line={line}
            meaning={meaning}
            over={words.over}
            voice={helped === "read" ? { ...voice, isOff: true } : voice}
            comes={turn.kind === "grow" ? "grows" : "stands"}
            moved={moved}
            first={turn.kind === "grow" ? picturedIn(clip.line, line) : undefined}
            isHushed={isSpeaking || isOver}
            slowerTaps={slowerTaps}
            rows={rowsOfLines[clip.line]}
            canChange={turn.change !== undefined}
            onAlone={setIsOneWord}
            onEvent={(event) => {
              if (event.type === "heard") onHeard(event);
              else if (turn.change !== undefined) send(turn.change);
            }}
          />
        ) : turn.change === undefined ? (
          title
        ) : (
          <GroundText
            over={words.over}
            size="line"
            beside={<ChangeButton onPress={() => turn.change && send(turn.change)} />}
          >
            {words.large}
          </GroundText>
        )}
        {toChoose === undefined ? (
          dots(
            <>
              {justNod}
              {saysWhoHears(turn, story) && (
                <p className="max-w-72 pt-1.5 text-ui-note text-balance text-muted-foreground">
                  {noEars}
                </p>
              )}
            </>,
          )
        ) : (
          <LinesToChoose
            lines={toChoose}
            isOver={isOver}
            onChoose={({ press }) => send(press)}
            other={justNod}
          >
            {dots()}
          </LinesToChoose>
        )}
        {turn.kind === "grow" && standsThere && (
          <div className={cn(isOneWord && "invisible")}>
            <LetterNote line={line} told={lettersTold} />
          </div>
        )}
      </TalkGround>
      <TalkFoot
        form="turn"
        line={line}
        speaking={speaking}
        chooses={toChoose !== undefined}
        help={helpOf(turn, standsThere)}
        wasTooShort={turn.isSecondTry}
        isOver={isOver}
        instead={
          hasPicture ? (
            <div ref={foot}>
              <LinePictureView
                picture={picture}
                word={pictured}
                timing={line.clip?.timing}
                className={cn("w-56 lg:w-64", toChoose !== undefined && "compact:w-44")}
              />
            </div>
          ) : undefined
        }
        hasHint={turn.explainsButton}
        clock={voice.clock}
        onEvent={act}
      />
    </>
  );
}

interface OwnWordTurnProps {
  turn: MomentOf<"say-after">;
  words: string;
}

function OwnWordTurn({ turn, words }: OwnWordTurnProps) {
  const { talk, voice, speaking, onCanTalk, send } = useTalkNow();
  const { line: thanks } = lineOf(talk, { line: "thank-you", voice: talk.voice });
  const particle = useMemo(() => lineWords(thanks).filter((word) => word.isParticle), [thanks]);
  const word = particle[0];
  const polite = useMemo<WordLine>(() => lineOfWords(thanks, particle), [particle, thanks]);
  const [phase, setPhase] = useState<"ready" | "speaking">("ready");
  const parts = useSpokenParts(voice);
  const isHeard = hasCard(turn.told);

  function act(event: TurnFootEvent) {
    if (event.type === "canTalk") onCanTalk(event.canTalk);
    if (event.type === "done") send(turn.cannotTalk);
    if (event.type === "began") parts.stop();
    setPhase(event.type === "began" ? "speaking" : "ready");
    if ("ms" in event) send({ ...turn.said, ms: event.ms });
  }

  const sayWord =
    word &&
    (() => parts.say([{ line: thanks, from: word.from, to: word.from + word.syllables.length }]));

  return (
    <>
      <TalkGround
        screen={`${turn.at}`}
        card={
          isHeard && <HeardCard at={turn.at} told={turn.told} isHushed={phase === "speaking"} />
        }
      >
        <GroundText
          over={
            <>
              {[...sentencesOf(turn.told), `There is no recording of ${words}.`].join(" ")} Say it
              as you always do, and add {word && <ThaiWord word={word} />}. {turn.asks ?? sayIt}
            </>
          }
          size="line"
          beside={turn.change && <ChangeButton onPress={() => turn.change && send(turn.change)} />}
        >
          {`${startingLarge(words)}.`}
        </GroundText>
        {sayWord !== undefined && !voice.isOff && (
          <QuietButton onPress={sayWord} className="w-fit">
            Hear the polite word
          </QuietButton>
        )}
        <VoiceDots
          line={polite}
          phase={phase === "speaking" ? phase : speaking === "quietly" ? "quietly" : phase}
          voice={voice}
        />
      </TalkGround>
      <TalkFoot
        form="turn"
        line={polite}
        speaking={speaking}
        wasTooShort={turn.isSecondTry}
        hasHint={turn.explainsButton}
        clock={voice.clock}
        onEvent={act}
      />
    </>
  );
}

interface ChangeButtonProps {
  onPress: () => void;
}

function ChangeButton({ onPress }: ChangeButtonProps) {
  return (
    <QuietButton isAnswer onPress={onPress} className="shrink-0">
      Change
    </QuietButton>
  );
}

interface LinesToTakeProps {
  over: ReactNode;
  options: readonly ChoiceOption[];
  onTake: (option: ChoiceOption) => void;
}

function LinesToTake({ over, options, onTake }: LinesToTakeProps) {
  const { talk } = useTalkNow();
  useStageKeys(
    Object.fromEntries(options.map((option, place) => [`${place + 1}`, () => onTake(option)])),
  );
  return (
    <div>
      <h1
        tabIndex={-1}
        className="text-ui-lead font-normal text-balance text-muted-foreground outline-none"
      >
        {over}
      </h1>
      <ul className="-mx-3 flex flex-col gap-2 pt-2.5">
        {options.map((option) => (
          <li key={option.id}>
            <button
              type="button"
              onClick={() => onTake(option)}
              className={cn(
                answerEdge,
                heardType,
                "min-h-14 w-full rounded-[22px] bg-card px-4 py-2.5 text-left text-balance text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
              )}
            >
              {wordsOfOption(option, talk)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface TurnWords {
  readonly over: ReactNode;
  readonly large: string;
  /** The large words are the Learner's line, and not a question to them. */
  readonly isLine: boolean;
}

function wordsOf(turn: Turn, large: string, line: WordLine): TurnWords {
  const told = sentencesOf(turn.told).join(" ");
  const { asks } = turn;
  if (turn.kind === "say-after" && turn.missedWord !== undefined) {
    const word = lineWords(line)[turn.missedWord];
    const over = (
      <>
        Once more, with {word && <ThaiWord word={word} />}. {asks ?? sayIt}
      </>
    );
    return { over, large, isLine: true };
  }
  if (turn.kind !== "speak") {
    return { over: withAsked(told, asks, "Listen first, then say it:"), large, isLine: true };
  }
  if (!turn.showsMeaning && turn.helped === "none") {
    const over = told === "" ? undefined : told;
    return { over, large: asks ?? "What do you say?", isLine: false };
  }
  const before = turn.helped !== "none" && turn.why !== undefined ? turn.why : told;
  return { over: withAsked(before, asks, sayIt), large, isLine: true };
}

function helpOf(turn: Turn, isThere: boolean): "help" | "slower" | undefined {
  if (isThere) return "slower";
  return turn.kind === "speak" && turn.help !== undefined ? "help" : undefined;
}

function clipOf(turn: Turn, voice: Voice): Clip {
  return turn.kind === "speak" ? { line: turn.line, voice } : (turn.clip ?? { line: "", voice });
}

function saysWhoHears({ explainsButton, step }: Turn, { evening, isRunning }: StoryNow): boolean {
  return explainsButton && step.at === 1 && isRunning && evening <= 2;
}

const sayIt = "Say:";

const pauseAfterVoice = 350;

/** How much longer a screen stays for its picture, in ms. */
const longestWait = 800;

/** How long the movements in an element still take, in ms. */
function timeLeft(element: HTMLElement): number {
  return Math.max(
    0,
    ...element.getAnimations({ subtree: true }).map(({ effect, currentTime }) => {
      const end = Number(effect?.getComputedTiming().endTime ?? 0);
      return Number.isFinite(end) ? end - Number(currentTime ?? 0) : 0;
    }),
  );
}

/** A tap that hits no button, or Enter, while `isOn`. */
function useTapAnywhere(isOn: boolean, act: () => void): void {
  const onTap = useEffectEvent(({ target }: globalThis.MouseEvent) => {
    if (target instanceof Element && target.closest('button, [role="dialog"]') === null) act();
  });
  useEffect(() => {
    if (!isOn) return;
    const tap = (event: globalThis.MouseEvent) => onTap(event);
    document.addEventListener("click", tap);
    return () => document.removeEventListener("click", tap);
  }, [isOn]);
  useStageKeys({ Enter: isOn ? act : undefined });
}
