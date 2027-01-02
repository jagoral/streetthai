import { useState } from "react";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { answerEdge } from "../daily-talk/talk-classes.ts";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround, ThaiWord } from "../daily-talk/talk-screen.tsx";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { useLineVoice } from "../daily-talk/use-line-voice.ts";
import { cn } from "../../lib/utils.ts";
import { StreetPicture } from "../street-pictures/street-picture.tsx";
import { PictureCards, SoupCards } from "./answer-cards.tsx";
import { CardsBelow } from "./desk-screens.tsx";
import { LinesInTurn, type SaidInTalk } from "./lines-in-turn.tsx";
import { NewWords, politeWordOf, useGoOnAfter, HowToSpeak } from "./new-words.tsx";
import { WordLink } from "./plain-screen.tsx";
import { SoupPicture } from "./soup-picture.tsx";
import { SoupAnswers } from "./soup-screens.tsx";
import { TalkTurn } from "./talk-turn.tsx";
import { VisitCard, YouSaid } from "./visit-card.tsx";
import { soupWords, type VisitLine } from "./visit-lines.ts";
import { useVisitNow } from "./visit-now.ts";
import { linesOfTurn, otherSoup, type FirstVisit, type TaughtLine } from "./visit-run.ts";
import { WordToHear } from "./words-that-sound.tsx";

/** "Ploy is back." The Learner speaks first. */
export function SayHello() {
  const { visit, lines, own } = useVisitNow();
  const isFirstTurn = visit.linesReady.length === 0 && visit.said.length === 0;
  return (
    <TalkTurn
      over="Ploy is back. Say to her:"
      asks={lines.own("hello", own).meaning}
      showsMeaning
      note={isFirstTurn ? <HowToSpeak /> : "Help is one tap away."}
      says={[lines.own("hello", own)]}
      others={[lines.own("there-yet#1", own), lines.own("and-you", own)]}
    />
  );
}

/** Her question, and two lines of the Learner in one go. */
export function AnswerPloy() {
  const { lines, own } = useVisitNow();
  return (
    <TalkTurn
      card={{ who: "ploy", says: lines.ploySays }}
      before={<YouSaid said={[lines.own("hello", own)]} />}
      asks="Answer her. Then ask her back."
      showsMeaning={false}
      says={[lines.own("there-yet#1", own), lines.own("and-you", own)]}
      others={[lines.own("hello", own)]}
    />
  );
}

/** A question to the ear: did she say the word that the Learner knows? */
export function HasSheEaten() {
  const { visit, lines, own, send } = useVisitNow();
  const isAnswered = visit.step === "she-has";
  const isRight = isAnswered && visit.wrong === null;
  useGoOnAfter(isRight ? timeToRead : undefined);
  const yang = lines.word(lines.own("there-yet#1", own), 0);
  const already = lines.word(lines.ployHasEaten, 2);
  return (
    <>
      <TalkGround
        screen={`${isAnswered}`}
        card={<VisitCard who="ploy" says={[lines.ployHasEaten]} isInEnglish={isAnswered} />}
      >
        <YouSaid said={[lines.own("there-yet#1", own), lines.own("and-you", own)]} />
        {isAnswered ? (
          <div role="status">
            <GroundText size="question">{isRight ? "Yes, she has." : "She has."}</GroundText>
            {!isRight && (
              <p className="pt-1.5 text-ui-lead text-balance text-muted-foreground">
                “Not yet” has the word {yang && <ThaiWord word={yang} />} in it. She said{" "}
                {already && <ThaiWord word={already} />}, “already”.
              </p>
            )}
          </div>
        ) : (
          <>
            <GroundText size="question">Has she eaten?</GroundText>
            <p className="text-ui-lead text-balance text-muted-foreground">
              You know one word for “not yet”. Did she say it?
            </p>
          </>
        )}
      </TalkGround>
      {!isAnswered ? (
        <TalkFoot
          form="choice"
          answers={["Yes", "Not yet"]}
          onEvent={({ which }) => send({ type: "choose", choice: which === 0 ? "yes" : "not-yet" })}
        />
      ) : (
        <TalkFoot form="step" go="Go on" onEvent={() => send({ type: "go" })} />
      )}
    </>
  );
}

const timeToRead = 1200;

/** Three lines, and one of them fits. */
export function TheBanana() {
  const { visit, lines, own, voice, send } = useVisitNow();
  const { wrong } = visit;
  const [isCardOver, setIsCardOver] = useState(false);
  const [isShown, setIsShown] = useState(false);
  const [now, setNow] = useState<number>();
  const isWritten = voice.isWritten || isShown || wrong !== null;
  const banana = lines.word(lines.ployGives[0], 0);
  const wrongLine = bananaLines.find((line) => line === wrong);
  return (
    <>
      <TalkGround
        card={
          <VisitCard
            who="ploy"
            says={lines.ployGives}
            isInEnglish
            isHushed={now !== undefined}
            onHeard={() => {
              if (isCardOver) return;
              setIsCardOver(true);
              if (!voice.isOff) setNow(0);
            }}
          />
        }
      >
        <div role={wrongLine === undefined ? undefined : "status"}>
          {wrongLine === undefined ? (
            <h1 tabIndex={-1} className="text-ui-xl text-balance outline-none">
              {banana && <ThaiWord word={banana} />}, a banana! What do you say now?
            </h1>
          ) : (
            <h1 tabIndex={-1} className="text-ui-xl text-balance outline-none">
              {`That one is “${lines.own(wrongLine, own).meaning}”`}
            </h1>
          )}
          <p className="pt-1 text-ui-lead text-balance text-muted-foreground">
            {wrongLine === undefined
              ? "Only one of these fits."
              : "She gives you something, so it doesn't fit. What does?"}
          </p>
        </div>
        <ul className="-mx-2 flex flex-col gap-2">
          {bananaLines.map((line, place) => (
            <li key={line}>
              <LineToTake
                said={lines.own(line, own)}
                name={places[place] ?? ""}
                isNow={now === place}
                isWritten={isWritten}
                isTapped={wrong === line}
                onPlay={() => setNow(now === place ? undefined : place)}
                onOver={() =>
                  setNow((before) =>
                    before === place && place + 1 < bananaLines.length && wrong === null
                      ? place + 1
                      : undefined,
                  )
                }
                onTake={() => send({ type: "choose", choice: line })}
              />
            </li>
          ))}
        </ul>
        {!voice.isWritten && wrong === null && (
          <WordLink onPress={() => setIsShown(!isShown)} className="self-center">
            {isShown ? "Hide the writing" : "Show them in writing"}
          </WordLink>
        )}
      </TalkGround>
    </>
  );
}

const bananaLines = ["there-yet#1", "thank-you", "hello"] as const satisfies readonly TaughtLine[];

const places = ["First voice", "Second voice", "Third voice"] as const;

interface LineToTakeProps {
  said: VisitLine;
  name: string;
  isNow: boolean;
  isWritten: boolean;
  isTapped: boolean;
  onPlay: () => void;
  onOver: () => void;
  onTake: () => void;
}

function LineToTake({ isNow, onOver, ...row }: LineToTakeProps) {
  return isNow ? <SoundingLine {...row} onOver={onOver} /> : <QuietLine {...row} />;
}

type QuietLineProps = Omit<LineToTakeProps, "isNow" | "onOver">;

function SoundingLine({ onOver, ...row }: Omit<LineToTakeProps, "isNow">) {
  const { voice } = useVisitNow();
  const { line } = row.said;
  const [first] = useState(() => [{ line, speed: "usual" } as const]);
  const { ride } = useLineVoice({ line, voice, first, isHushed: false, onOver });
  return <QuietLine {...row} ride={ride} isPlaying />;
}

interface LineLook extends QuietLineProps {
  ride?: ReturnType<typeof useLineVoice>["ride"];
  isPlaying?: boolean;
}

function QuietLine({
  said,
  name,
  isWritten,
  isTapped,
  onPlay,
  onTake,
  ride,
  isPlaying = false,
}: LineLook) {
  const { voice } = useVisitNow();
  return (
    <div
      role="group"
      aria-label={name}
      className={cn(
        "flex items-center gap-3 rounded-[26px] py-2 pr-2.5 pl-2.5 [--background:var(--card)]",
        isTapped ? answerEdge : "bg-card text-card-foreground",
      )}
    >
      {!voice.isOff && <LinePlay isPlaying={isPlaying} onPress={onPlay} surface="card" />}
      <div className="min-w-0 flex-1">
        {isWritten ? (
          <TalkWords line={said.line} largest={22} least={16} {...(ride && { ride })} />
        ) : (
          <span aria-hidden="true" className="flex gap-2">
            {Array.from({ length: 8 }, (_, dot) => (
              <span
                key={dot}
                className={cn("size-1.75 rounded-full", isPlaying ? "bg-foreground" : "bg-input")}
              />
            ))}
          </span>
        )}
      </div>
      {isTapped ? (
        <p className="px-3 text-ui-note text-muted-foreground">Your choice</p>
      ) : (
        <button
          type="button"
          onClick={onTake}
          className="min-h-12 rounded-[20px] bg-secondary px-4 text-ui-note font-medium text-secondary-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border"
        >
          This one
        </button>
      )}
    </div>
  );
}

/** "Thank you.", which nobody prepared. */
export function SayThanks() {
  const { lines, own } = useVisitNow();
  return (
    <NewWords said={lines.own("thank-you", own)} over="Tell her:" note={undefined} waits={false} />
  );
}

/** The same for somebody who has known the line for long. */
export function ThanksFromMemory() {
  const { lines, own } = useVisitNow();
  return (
    <TalkTurn
      card={{ who: "ploy", says: lines.ployGives, isInEnglish: true }}
      asks="What do you say now?"
      showsMeaning={false}
      note="You have known it for a long time."
      says={[lines.own("thank-you", own)]}
      others={[lines.own("there-yet#1", own), lines.own("hello", own)]}
    />
  );
}

/** The talk as it was said, and how much of it was new. */
export function WholeTalk() {
  const { visit, lines, own, send } = useVisitNow();
  const [taps, setTaps] = useState(0);
  const mine = (...ids: readonly [TaughtLine, ...TaughtLine[]]): SaidInTalk => {
    const [first, ...more] = ids;
    return { by: "you", said: [lines.own(first, own), ...more.map((id) => lines.own(id, own))] };
  };
  const talk: readonly SaidInTalk[] = [
    mine("hello"),
    { by: "ploy", said: lines.ploySays },
    mine("there-yet#1", "and-you"),
    { by: "ploy", said: [lines.ployHasEaten] },
    { by: "ploy", said: lines.ployGives },
    mine("thank-you"),
  ];
  return (
    <>
      <TalkGround>
        <GroundText size="question">You and Ploy, in Thai.</GroundText>
        <p className="text-ui-lead text-balance text-muted-foreground">{howMuchWasNew(visit)}</p>
        <LinesInTurn lines={talk} allTaps={taps} />
      </TalkGround>
      <TalkFoot
        form="step"
        go="Eat your banana and go home"
        other="Hear the whole talk"
        onEvent={({ type }) => (type === "go" ? send({ type: "go" }) : setTaps(taps + 1))}
      />
    </>
  );
}

function howMuchWasNew(visit: FirstVisit): string {
  if (visit.from === "start") {
    return "Three lines you had ready. The fourth you picked up on the way.";
  }
  const inTalk: readonly TaughtLine[] = [
    "hello",
    "im-good#2",
    "there-yet#1",
    "and-you",
    "thank-you",
  ];
  const count = inTalk.filter((line) => visit.fresh.includes(line)).length;
  if (count === 0) return "You had seen every line before.";
  if (count === inTalk.length) return "Every line was new.";
  return count === 1
    ? "One line was new. The rest you had seen before."
    : `${numbers[count] ?? count} lines were new. The rest you had seen before.`;
}

const numbers = ["No", "One", "Two", "Three", "Four", "Five"] as const;

/** Somebody from the old app has no soup yet. */
export function BuySoup() {
  const { send } = useVisitNow();
  return (
    <>
      <TalkGround>
        <GroundText size="question">On the way home you buy soup.</GroundText>
        <p className="text-ui-lead text-muted-foreground">Which one do you take?</p>
      </TalkGround>
      <CardsBelow>
        <SoupCards onChoose={(choice) => send({ type: "choose", choice })} />
      </CardsBelow>
    </>
  );
}

/** A woman on the stairs asks about the soup. */
export function OnTheStairs() {
  const { visit, lines, own } = useVisitNow();
  const soup = visit.soup ?? "spicy";
  const [whole] = linesOfTurn(visit);
  const word = { ...lines.soup(soup, own), meaning: `${soupWords[soup]}.` };
  return (
    <TalkTurn
      card={{ who: "woman", says: [lines.isItSpicy] }}
      before={
        <div className="flex items-start gap-3 pb-2">
          <div className="flex-1">
            <GroundText size="question">A woman you don't know.</GroundText>
            <p className="pt-1.5 text-ui-lead text-pretty text-muted-foreground">
              You bought your soup on the way home. She comes up the stairs with her keys, points at
              your bag, and asks.
            </p>
          </div>
          <SoupPicture soup={soup} className="mt-1 h-14 w-17 shrink-0 rounded-[18px]" />
        </div>
      }
      shortBefore={
        <p className="text-ui-lead text-pretty text-muted-foreground">
          A woman you don't know comes up the stairs. She points at your soup and asks.
        </p>
      }
      asks="Answer her."
      showsMeaning={false}
      says={[whole === undefined ? word : lines.own(whole, own)]}
      others={[lines.soup(otherSoup(soup), own), lines.own("there-yet#1", own)]}
    />
  );
}

/** The same for somebody who has never heard her question. */
export function AnswerByChoice() {
  const { visit, lines, send } = useVisitNow();
  const { wrong } = visit;
  const soup = visit.soup ?? "spicy";
  return (
    <>
      <TalkGround card={<VisitCard who="woman" says={[lines.isItSpicy]} isInEnglish />}>
        <div role={wrong === null ? undefined : "status"}>
          <GroundText size="question">
            {wrong === null
              ? "A woman you don't know."
              : `That says: ${soupWords[otherSoup(soup)].toLowerCase()}.`}
          </GroundText>
          <p className="pt-1.5 text-ui-lead text-balance text-muted-foreground">
            {wrong === null
              ? "She points at the soup that you just bought, and asks."
              : "Look at your soup once more. What do you tell her?"}
          </p>
        </div>
        <SoupPicture soup={soup} className="h-16 w-19 rounded-[18px]" />
      </TalkGround>
      <CardsBelow>
        <SoupAnswers
          hasEnglish
          tapped={wrong}
          onChoose={(choice) => send({ type: "choose", choice })}
        />
      </CardsBelow>
    </>
  );
}

/** The whole, polite answer, which is new. */
export function WholeAnswer() {
  const { visit, lines, own } = useVisitNow();
  const isSpicy = visit.soup === "spicy";
  const said = lines.own(linesOfTurn(visit)[0] ?? "not-spicy", own);
  const very = lines.word(said, 1);
  const polite = politeWordOf(said);
  const ends = <>{polite && <ThaiWord word={polite} />} it is a whole, friendly answer.</>;
  return (
    <NewWords
      said={said}
      over={isSpicy ? "She looks at the chilies. Tell her:" : "She looks at your soup. Tell her:"}
      waits={false}
      note={
        isSpicy ? (
          <>
            {very && <ThaiWord word={very} />} is new: “very”. With your {ends}
          </>
        ) : (
          <>With your {ends}</>
        )
      }
    />
  );
}

/** She says a word that only Ploy could have told her. */
export function HerWord() {
  const { visit, lines, own, send } = useVisitNow();
  const soup = visit.soup ?? "spicy";
  const isWrong = visit.wrong !== null;
  const banana = lines.word(lines.womanKnows[0], 0);
  const answer = lines.own(soup === "spicy" ? "is-this-one-spicy#1" : "not-spicy", own);
  return (
    <>
      <TalkGround
        screen={`${isWrong}`}
        card={<VisitCard who="woman" says={lines.womanKnows} isInEnglish={isWrong} />}
      >
        {isWrong ? (
          <div role="status">
            <GroundText size="question">No, your banana.</GroundText>
            <p className="pt-1.5 text-ui-lead text-balance text-muted-foreground">
              {banana && <ThaiWord word={banana} />} is a banana. You heard it from Ploy. Now she
              waits for an answer.
            </p>
          </div>
        ) : (
          <>
            <YouSaid said={[answer]} />
            <GroundText size="question">Two steps up, she turns round.</GroundText>
            <p className="text-ui-lead text-muted-foreground">What is she talking about?</p>
          </>
        )}
      </TalkGround>
      {isWrong ? (
        <TalkFoot form="step" go="Answer her" onEvent={() => send({ type: "go" })} />
      ) : (
        <CardsBelow>
          <PictureCards
            onChoose={(choice) => send({ type: "choose", choice })}
            cards={[
              { id: "banana", name: "Your banana", picture: <BananaPicture /> },
              {
                id: "soup",
                name: "Your soup",
                picture: <SoupPicture soup={soup} className="absolute inset-0" />,
              },
            ]}
          />
        </CardsBelow>
      )}
    </>
  );
}

/** Ploy's bananas, cut out of the picture of her desk. */
export function BananaPicture() {
  return (
    <span data-slot="banana" className="absolute inset-0 overflow-hidden">
      <StreetPicture
        name="ploy/desk"
        format="tile"
        className="absolute top-1/2 left-0 h-auto w-[330%] max-w-none -translate-y-[71%] rounded-none"
      />
    </span>
  );
}

/** "Was it good?", with everything that somebody needs for the answer. */
export function WasItGood() {
  const { visit, lines, own } = useVisitNow();
  const good = lines.word(lines.womanKnows[1], 0);
  const spicyAnswer = lines.own("is-this-one-spicy#1", own);
  const very = lines.word(spicyAnswer, 1);
  const knowsVery = visit.soup === "spicy" || !visit.fresh.includes("is-this-one-spicy#1");
  return (
    <TalkTurn
      card={{ who: "woman", says: lines.womanKnows, isInEnglish: true, isSilentAtFirst: true }}
      over="Tell her:"
      asks={lines.own("delicious", own).meaning}
      showsMeaning
      note={
        <>
          {good && <ThaiWord word={good} />} is “good”.{" "}
          {knowsVery ? "To say yes, say her word again, and “very”." : "Say it, and add:"}
          {!knowsVery && very && <WordToHear said={spicyAnswer} word={very} meaning="“very”" />}
        </>
      }
      says={[lines.own("delicious", own)]}
      others={[lines.own("thank-you", own), lines.own("there-yet#1", own)]}
    />
  );
}

/** The question that stays open. */
export function HowDoesSheKnow() {
  const { lines, own, send } = useVisitNow();
  return (
    <>
      <TalkGround
        card={<VisitCard who="woman" says={lines.womanKnows} isInEnglish isSilentAtFirst />}
      >
        <YouSaid said={[lines.own("delicious", own)]} isSaidFirst />
        <div className="pt-3">
          <GroundText size="question">How does she know? Only Ploy saw it.</GroundText>
          <p className="pt-1.5 text-ui-lead text-muted-foreground">She laughs and goes upstairs.</p>
        </div>
      </TalkGround>
      <TalkFoot form="step" go="Go inside" onEvent={() => send({ type: "go" })} />
    </>
  );
}
