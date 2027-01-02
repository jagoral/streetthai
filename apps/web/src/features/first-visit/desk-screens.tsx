import { politeWords, voices, type Voice } from "@streetthai/content";
import { useEffect, useState } from "react";
import { cn } from "../../lib/utils.ts";
import { LetterNote } from "../daily-talk/letter-note.tsx";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround, ThaiWord } from "../daily-talk/talk-screen.tsx";
import type { LineVoice } from "../daily-talk/use-line-voice.ts";
import { AnswerCards, lineName } from "./answer-cards.tsx";
import { useLowPhone } from "../talk-page/use-media.ts";
import { NewWords, politeWordOf, HowToSpeak, WhoHeard } from "./new-words.tsx";
import { LinesInTurn } from "./lines-in-turn.tsx";
import { Chip } from "./soup-screens.tsx";
import { wordAlone, type VisitLine } from "./visit-lines.ts";
import { useVisitNow } from "./visit-now.ts";
import { linesForPloy, linesOfPloysTalk, linesOfTurn, type TaughtLine } from "./visit-run.ts";
import { useVisitLine, WordsThatSound } from "./words-that-sound.tsx";

/** "Ploy sits beside you", with the lines that somebody needs for her. */
export function BeforeTalk() {
  const { visit, lines, own, send } = useVisitNow();
  const { all: toGet } = linesForPloy(visit);
  const isOld = visit.from === "old-app";
  const needed: readonly TaughtLine[] = isOld ? linesOfPloysTalk : toGet;
  const hasNew = needed.some((line) => visit.fresh.includes(line));
  return (
    <>
      <TalkGround>
        <GroundText size="question">Your first day at work. Ploy sits beside you.</GroundText>
        <p className="text-ui-lead text-balance text-muted-foreground">
          {isOld
            ? "It is half past twelve, and you haven't eaten. She is back in a minute."
            : "It is half past twelve, you haven't eaten, and she is back in a minute. You need three small lines."}
        </p>
        <ul className="mt-2 divide-y divide-border rounded-[26px] bg-card px-4.5 text-card-foreground [--background:var(--card)]">
          {needed.map((line) => {
            const said = line === "im-good#2" ? lines.ploySays[1] : lines.own(line, own);
            return isOld ? (
              <LineToGet key={line} line={line} />
            ) : (
              <li key={line} className="py-3.5 text-ui-lead">
                {said.meaning}
              </li>
            );
          })}
        </ul>
      </TalkGround>
      <TalkFoot
        form="step"
        go={!isOld ? "Get the first one" : hasNew ? "Get the new ones" : "Talk to Ploy"}
        onEvent={() => send({ type: "go" })}
      />
    </>
  );
}

interface LineToGetProps {
  line: TaughtLine;
}

function LineToGet({ line }: LineToGetProps) {
  const { visit, lines, own } = useVisitNow();
  const isHers = line === "im-good#2";
  const said = isHers ? lines.ploySays[1] : lines.own(line, own);
  const { toggle } = useVisitLine(said);
  return (
    <li>
      <button
        type="button"
        onClick={toggle}
        className="flex min-h-13 w-full items-center justify-between gap-3 py-2.5 text-left touch-control"
      >
        <span className="text-ui-lead">{`${isHers ? "Ploy: " : ""}${said.meaning}`}</span>
        <span className="shrink-0 text-ui-note text-muted-foreground">
          {visit.fresh.includes(line) ? "New" : "You know it"}
        </span>
      </button>
    </li>
  );
}

/** *kâ* or *kráp*, asked once. */
export function PoliteWordQuestion() {
  const { visit, lines, send } = useVisitNow();
  const isLow = useLowPhone();
  const knowsHello = !visit.fresh.includes("hello");
  return (
    <>
      <TalkGround>
        {knowsHello ? (
          <>
            <GroundText size="question">Your first day at work. Ploy sits beside you.</GroundText>
            <p className="text-ui-lead text-balance text-muted-foreground">
              It is half past twelve, and you haven't eaten. Which word do you end your lines with?
            </p>
          </>
        ) : (
          <>
            <GroundText size="line">{lines.helloAlone.meaning}</GroundText>
            <WordsThatSound said={lines.helloAlone} isSaidFirst largest={isLow ? 34 : 46} />
            <p className="pt-2 text-ui-xl text-balance">
              One small word makes it polite. Which one is yours?
            </p>
          </>
        )}
      </TalkGround>
      <CardsBelow>
        <AnswerCards
          largest={isLow ? 24 : 32}
          onChoose={(id) => {
            const voice = voices.find((one) => one === id);
            if (voice !== undefined) send({ type: "polite-word", voice });
          }}
          cards={polite.map(({ voice, note }) => {
            const hello = lines.own("hello", voice);
            const word = politeWordOf(hello);
            return {
              id: voice,
              line: word === undefined ? hello.line : wordAlone(hello, word),
              note,
            };
          })}
        />
      </CardsBelow>
    </>
  );
}

const polite = [
  { voice: "female", note: "Women usually say this." },
  { voice: "male", note: "Men usually say this." },
] as const satisfies readonly { readonly voice: Voice; readonly note: string }[];

interface CardsBelowProps {
  children: React.ReactNode;
}

/** Answers at the foot of a screen, where the thumb is. */
export function CardsBelow({ children }: CardsBelowProps) {
  return (
    <div
      data-slot="talk-foot"
      data-form="cards"
      className="shrink-0 px-5 pt-2 pb-[max(28px,env(safe-area-inset-bottom,0px))] compact:pb-5 lg:mx-auto lg:w-full lg:max-w-125"
    >
      {children}
    </div>
  );
}

/** "Hello!", "Not yet." and "And you?", one after the other. */
export function LineForPloy() {
  const { visit, lines, own, speaking, send } = useVisitNow();
  const [isFirst] = useState(visit.linesReady.length === 0);
  const [hasFound] = useState(!visit.hasMissedWord);
  const line = linesOfTurn(visit)[0] ?? "hello";
  const said = lines.own(line, own);
  const ending = politeWordOf(said);
  const word = ending && <ThaiWord word={ending} />;
  const usual = politeWordOf(lines.own("hello", own));
  const other = own === "female" ? "male" : "female";
  const yang = lines.word(lines.own("there-yet#1", own), 0);
  return (
    <NewWords
      key={own}
      said={said}
      over={line === "and-you" ? "Now you ask her:" : undefined}
      waits
      note={
        line === "hello" ? (
          isFirst && <HowToSpeak />
        ) : line === "there-yet#1" ? (
          <>
            {hasFound ? "You found it: " : "Here it is: "}
            {yang && <ThaiWord word={yang} />}. Your polite word comes at the end. Now say it.
          </>
        ) : own === "female" ? (
          <>
            It goes up: in a question, your {usual && <ThaiWord word={usual} />} becomes {word}. Now
            ask her.
          </>
        ) : (
          "Your polite word is always the same."
        )
      }
      after={isFirst && speaking === "aloud" ? <WhoHeard /> : undefined}
      {...(line === "hello" && {
        change: {
          words: `Not ${politeWords[own].syllable.soundSpelling}? Change it`,
          onPress: () => send({ type: "polite-word", voice: other }),
        },
      })}
    />
  );
}

/** Ploy's question, in which the Learner finds the word for "not yet" before anybody tells them. */
export function FindNotYet() {
  const { visit, lines, lettersTold, send } = useVisitNow();
  const [, asks] = lines.ploySays;
  const said = useVisitLine(asks, { isSaidFirst: true });
  const { wrong } = visit;
  const { say } = said;
  const words = wordsOfQuestion.map((one, place) => ({ ...one, word: lines.word(asks, place) }));
  const tapped = words.find(({ id }) => id === wrong);

  useEffect(() => {
    if (wrong !== null) say([{ line: asks.line, speed: "slow" }]);
  }, [wrong]);

  return (
    <>
      <TalkGround>
        <GroundText over="Then Ploy asks you:" size="line" beside={<Hear said={asks} {...said} />}>
          {asks.meaning}
        </GroundText>
        <p className="text-ui-note text-balance text-muted-foreground">
          Word for word: “Eat rice, or not yet?” It is a friendly hello.
        </p>
        <p
          role={tapped === undefined ? undefined : "status"}
          className={cn("pt-2 text-ui-xl text-balance")}
        >
          {tapped === undefined
            ? "You haven't eaten. Which word must be “not yet”?"
            : `That one is “${tapped.meaning}”. Which word must be “not yet”?`}
        </p>
      </TalkGround>
      <CardsBelow>
        <div className="flex flex-col gap-2">
          <AnswerCards
            largest={22}
            onChoose={(choice) => send({ type: "choose", choice })}
            cards={words.flatMap(({ id, meaning, isHidden, word }) =>
              word === undefined
                ? []
                : [
                    {
                      id,
                      line: wordAlone(asks, word),
                      note: isHidden && wrong !== id ? "?" : meaning,
                      isTapped: wrong === id,
                      ...(isHidden && wrong !== id && { name: lineName(wordAlone(asks, word)) }),
                    },
                  ],
            )}
          />
          <LetterNote line={asks.line} told={lettersTold} />
        </div>
      </CardsBelow>
    </>
  );
}

interface HearProps extends Pick<LineVoice, "isPlaying" | "toggle" | "say"> {
  said: VisitLine;
}

/** Play and "Slower" beside the English of a line. */
function Hear({ said: { line }, isPlaying, toggle, say }: HearProps) {
  return (
    !useVisitNow().voice.isOff && (
      <span className="flex items-center gap-2">
        <LinePlay isPlaying={isPlaying} onPress={toggle} surface="ground" />
        <Chip isOnGround onPress={() => say([{ line, speed: "slow" }])}>
          Slower
        </Chip>
      </span>
    )
  );
}

const wordsOfQuestion = [
  { id: "gin", meaning: "eat", isHidden: false },
  { id: "kaao", meaning: "rice, meal", isHidden: false },
  { id: "rue", meaning: "or", isHidden: true },
  { id: "yang", meaning: "not yet", isHidden: true },
  { id: "ka", meaning: "polite", isHidden: false },
] as const;

/** Whether the polite word falls or goes up at the end of a question. */
export function FallsOrRises() {
  const { visit, lines, send } = useVisitNow();
  const asks = lines.own("and-you", "female");
  const said = useVisitLine(asks, { isSaidFirst: true });
  const { wrong } = visit;
  const { say } = said;
  const hello = lines.own("hello", "female");
  const not = lines.word(asks, 0);
  const about = lines.word(asks, 1);
  const [falling, rising] = [politeWordOf(hello), politeWordOf(asks)];

  useEffect(() => {
    if (wrong === null) return;
    say([hello, asks].map(({ line }) => ({ line, speed: "usual" })));
  }, [wrong]);

  return (
    <>
      <TalkGround>
        <GroundText over="Now you ask her:" size="line" beside={<Hear said={asks} {...said} />}>
          {asks.meaning}
        </GroundText>
        <p className="text-[2.5rem]/[1.4] compact:text-[2rem]/[1.3]">
          {not && <ThaiWord word={not} />} {about && <ThaiWord word={about} />}{" "}
          <span className="text-muted-foreground">?</span>
        </p>
        <p role={wrong === null ? undefined : "status"} className="pt-2 text-ui-xl text-balance">
          {wrong === null
            ? "Listen to your polite word at the end. Does it fall, or go up?"
            : "In “Hello” it falls. Here it does something else. Listen once more."}
        </p>
      </TalkGround>
      <CardsBelow>
        <AnswerCards
          onChoose={(choice) => send({ type: "choose", choice })}
          cards={[
            ...(falling === undefined
              ? []
              : [
                  {
                    id: "falls",
                    line: wordAlone(hello, falling),
                    note: "It falls.",
                    isTapped: wrong === "falls",
                  },
                ]),
            ...(rising === undefined
              ? []
              : [{ id: "rises", line: wordAlone(asks, rising), note: "It goes up." }]),
          ]}
        />
      </CardsBelow>
    </>
  );
}

/** Some days later: the lines that are ready, once each, before the next one. */
export function HearAgain() {
  const { visit, lines, own, send } = useVisitNow();
  return (
    <>
      <TalkGround>
        <GroundText over="Ploy is back in a minute." size="question">
          Hear your lines once more.
        </GroundText>
        <LinesInTurn
          saysAllFirst
          lines={visit.linesReady.map((line) => ({ by: "you", said: [lines.own(line, own)] }))}
        />
      </TalkGround>
      <TalkFoot form="step" go="Go on" onEvent={() => send({ type: "go" })} />
    </>
  );
}
