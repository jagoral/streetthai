import { useLowPhone } from "../talk-page/use-media.ts";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { LetterHint } from "../daily-talk/letter-note.tsx";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { heardType, questionType, softLift } from "../daily-talk/talk-classes.ts";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { TalkIcon } from "../daily-talk/talk-icon.tsx";
import { ScrollingMiddle, ThaiWord } from "../daily-talk/talk-screen.tsx";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { startingLarge } from "../daily-talk/talk-text.ts";
import { VoiceWave } from "../daily-talk/voice-wave.tsx";
import { AnswerCards, lineName, SoupCards } from "./answer-cards.tsx";
import { WordLink } from "./plain-screen.tsx";
import { SoupPicture } from "./soup-picture.tsx";
import { useListening } from "./use-listening.ts";
import { soupWords, wordAlone, type VisitLine } from "./visit-lines.ts";
import { useVisitNow } from "./visit-now.ts";
import { isSoup, orderOf, otherSoup, type Soup } from "./visit-run.ts";
import { useVisitLine, WordsThatSound } from "./words-that-sound.tsx";

interface PlainMiddleProps {
  children: ReactNode;
  below: ReactNode;
}

/** The middle of a screen without a place: what was heard at the top, and what to tap at the bottom. */
function PlainMiddle({ children, below }: PlainMiddleProps) {
  return (
    <ScrollingMiddle>
      <div className="flex min-h-full shrink-0 flex-col justify-between gap-6 compact:gap-4">
        <div className="shrink-0">{children}</div>
        {below !== null && (
          <div className="shrink-0 px-6 pb-[max(24px,env(safe-area-inset-bottom,0px))] compact:pb-4">
            {below}
          </div>
        )}
      </div>
    </ScrollingMiddle>
  );
}

interface TitleProps {
  children: string;
  note?: ReactNode;
}

function Title({ children, note }: TitleProps) {
  return (
    <div>
      <h1 tabIndex={-1} className={cn(questionType, "text-balance outline-none")}>
        {children}
      </h1>
      {note !== undefined && (
        <p className="pt-1.5 text-ui-lead text-balance text-muted-foreground">{note}</p>
      )}
    </div>
  );
}

const cardClassName =
  "mx-4 rounded-[26px] bg-card px-4 text-card-foreground [--background:var(--card)]";

/** The soup that was chosen, at the top of the screen, and its word under it. */
function OwnSoup({ soup, isSmall = false, children }: OwnSoupProps) {
  return (
    <>
      <div
        className={cn("relative", isSmall ? "h-35 compact:h-20" : "h-[36dvh] compact:h-[30dvh]")}
      >
        <SoupPicture soup={soup} className="absolute inset-0" />
        <span
          className={cn(
            softLift,
            "absolute bottom-3 left-4 rounded-full bg-card px-4.5 py-2 text-[min(1.0625rem,24px)]/[1.3] font-medium text-card-foreground",
          )}
        >
          {soupWords[soup]}
        </span>
      </div>
      <div className="flex min-h-16 flex-wrap items-center gap-x-3 bg-card px-4 py-2 text-card-foreground [--background:var(--card)]">
        {children}
      </div>
    </>
  );
}

interface OwnSoupProps {
  soup: Soup;
  isSmall?: boolean;
  children: ReactNode;
}

/** "That means “spicy”." The voice began with the tap on the bowl. */
export function YourWord() {
  const { visit, lines, voice, hasSignal, send, onOtherSoup, onHeardNothing } = useVisitNow();
  const soup = visit.soup ?? "spicy";
  const word = lines.soup(soup, "female");
  const said = useVisitLine(word, { isSaidFirst: true });
  const { hasFailed, say } = said;
  const { line } = word;

  useEffect(() => {
    if (hasFailed && hasSignal) say([{ line, speed: "usual" }]);
  }, [hasSignal]);

  const isMissing = hasFailed && !voice.isOff;
  return (
    <>
      <PlainMiddle
        below={
          !isMissing && (
            <p className="text-center text-ui-note">Two people beside you want soup, too.</p>
          )
        }
      >
        <OwnSoup soup={soup}>
          {!voice.isOff && (
            <LinePlay isPlaying={said.isPlaying} onPress={said.toggle} surface="card" />
          )}
          <div className="min-w-0 flex-1">
            {isMissing ? (
              <p role="status" className="text-ui-note">
                The voice isn't here yet.
              </p>
            ) : voice.isWritten ? (
              <TalkWords line={line} ride={said.ride} largest={28} least={19} />
            ) : (
              <VoiceWave line={line} {...said} clock={voice.clock} />
            )}
          </div>
          <WordLink onPress={onOtherSoup}>Other soup</WordLink>
        </OwnSoup>
        <div className="px-6 pt-5 compact:pt-3">
          {isMissing ? (
            <Title note="One moment of connection is enough for the whole evening.">
              {hasSignal ? "The voice didn't come." : "Your phone is offline."}
            </Title>
          ) : (
            <Title note="You know it, because you chose the soup.">
              {`That means “${soupWords[soup].toLowerCase()}”.`}
            </Title>
          )}
        </div>
      </PlainMiddle>
      {isMissing ? (
        <TalkFoot
          form="step"
          go="Try again"
          other="Go on in writing"
          onEvent={({ type }) =>
            type === "go" ? say([{ line, speed: "usual" }]) : send({ type: "go" })
          }
        />
      ) : (
        <TalkFoot
          form="step"
          go="Listen to them"
          {...(!voice.isOff && { other: "I heard nothing" })}
          onEvent={({ type }) => (type === "go" ? send({ type: "go" }) : onHeardNothing())}
        />
      )}
    </>
  );
}

/** "Which soup does she want?", and then the same about him. */
export function TheirOrder() {
  const { visit, lines, voice, send } = useVisitNow();
  const yours = visit.soup ?? "spicy";
  const isHis = visit.step === "his-order";
  const hers = orderOf("her", yours);
  const his = orderOf("him", yours);
  const asked = isHis ? his : hers;
  const word = lines.soup(asked, isHis ? "male" : "female");
  const [isShown, setIsShown] = useState(false);
  const own = lines.soup(yours, "female");
  const { wrong } = visit;
  const said = useVisitLine(word, { isSaidFirst: true });
  const { say } = said;

  useEffect(() => {
    if (wrong === null) return;
    say([own, word].map(({ line }) => ({ line, speed: "usual" })));
  }, [wrong]);

  const isWritten = voice.isWritten || isShown || said.hasFailed;
  return (
    <PlainMiddle
      below={
        <div className="flex flex-col gap-4">
          {wrong === null ? (
            <Title
              note={
                isWritten
                  ? "Read it. The line under a word is the voice, going up or down."
                  : isHis
                    ? undefined
                    : "It can be the same as yours. Listen as often as you like."
              }
            >
              {isHis ? "And which one does he want?" : "Which soup does she want?"}
            </Title>
          ) : (
            <div role="status">
              <Title note={whyNot(yours, asked, isHis)}>It isn't this one.</Title>
            </div>
          )}
          <SoupCards tapped={wrong} onChoose={(choice) => send({ type: "choose", choice })} />
        </div>
      }
    >
      <div className={cn(cardClassName, "divide-y divide-border")}>
        <AnsweredRow who="You" said={own} soup={yours} />
        {isHis && <AnsweredRow who="She" said={lines.soup(hers, "female")} soup={hers} />}
        <Row who={isHis ? "He" : "She"}>
          {!voice.isOff && (
            <LinePlay isPlaying={said.isPlaying} onPress={said.toggle} surface="card" />
          )}
          <div className="min-w-0 flex-1">
            {isWritten ? (
              <TalkWords line={word.line} ride={said.ride} largest={28} least={19} />
            ) : (
              <WaitingDots isPlaying={said.isPlaying} clipTime={said.clipTime} />
            )}
          </div>
          <span
            role="img"
            aria-label="Not answered yet"
            className="flex h-10 w-12 shrink-0 items-center justify-center rounded-[14px] bg-muted text-ui-lead"
          >
            ?
          </span>
        </Row>
        {(!voice.isOff || !isWritten) && (
          <div className="flex flex-wrap gap-2 py-3">
            {!voice.isOff && (
              <Chip onPress={() => say([{ line: word.line, speed: "slow" }])}>
                <TalkIcon name="slower" className="size-5" />
                Slower
              </Chip>
            )}
            {!isWritten && <Chip onPress={() => setIsShown(true)}>Show it</Chip>}
          </div>
        )}
      </div>
    </PlainMiddle>
  );
}

function whyNot(yours: Soup, asked: Soup, isHis: boolean): string {
  const [Their, They] = isHis ? ["His", "he"] : ["Her", "she"];
  const both = "Listen to both again.";
  if (yours === asked) return `${Their} order sounds like yours. ${both}`;
  return asked === "mild"
    ? `${Their} last word is yours. But ${They} says something in front of it. ${both}`
    : `${startingLarge(They ?? "")} says your last word, with nothing in front of it. ${both}`;
}

interface RowProps {
  who: string;
  children: ReactNode;
}

function Row({ who, children }: RowProps) {
  return (
    <div role="group" aria-label={who} className="flex min-h-18 items-center gap-3 py-3">
      <p className="min-w-8 shrink-0 text-ui-note">{who}</p>
      {children}
    </div>
  );
}

interface AnsweredRowProps {
  who: string;
  said: VisitLine;
  soup: Soup;
}

function AnsweredRow({ who, said, soup }: AnsweredRowProps) {
  const { voice } = useVisitNow();
  const voiceOfRow = useVisitLine(said);
  return (
    <Row who={who}>
      {!voice.isOff && (
        <LinePlay isPlaying={voiceOfRow.isPlaying} onPress={voiceOfRow.toggle} surface="card" />
      )}
      <div className="min-w-0 flex-1">
        {voice.isWritten ? (
          <TalkWords line={said.line} ride={voiceOfRow.ride} largest={28} least={19} />
        ) : (
          <VoiceWave line={said.line} {...voiceOfRow} clock={voice.clock} />
        )}
      </div>
      <span className="sr-only">{soupWords[soup]}</span>
      <SoupPicture soup={soup} className="h-10 w-12 shrink-0 rounded-[14px]" />
    </Row>
  );
}

/** As many dots for every voice, so that they say nothing about the words. */
function WaitingDots(playing: Parameters<typeof useListening>[0]) {
  const filled = useListening(playing, dotsOfVoice);
  return (
    <div aria-hidden="true" data-slot="waiting-dots" className="flex items-center gap-2">
      {Array.from({ length: dotsOfVoice }, (_, dot) => (
        <span
          key={dot}
          className={cn("size-1.75 rounded-full", dot < filled ? "bg-foreground" : "bg-input")}
        />
      ))}
    </div>
  );
}

const dotsOfVoice = 8;

interface ChipProps {
  /** It stands on the page itself and not on a card. */
  isOnGround?: boolean;
  onPress: () => void;
  children: ReactNode;
}

export function Chip({ isOnGround = false, onPress, children }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "flex min-h-11 items-center justify-center gap-1.75 rounded-[22px] px-4 py-1 text-center text-ui-note touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
        isOnGround
          ? cn(softLift, "bg-card text-card-foreground")
          : "flex-1 bg-muted text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Both words with their tone lines, for the first time. */
export function BothWords() {
  const { visit, lines, send } = useVisitNow();
  const yours = visit.soup ?? "spicy";
  const notSpicy = lines.soup("mild", "female");
  const not = lines.word(notSpicy, 0);
  const notWord = not && <ThaiWord word={not} />;
  return (
    <>
      <PlainMiddle below={<p className="text-center text-ui-note">She looks at your soup.</p>}>
        <div className="px-6">
          <Title
            note={
              visit.hasMissed ? (
                <>{notWord} in front means “not”.</>
              ) : yours === "spicy" ? (
                <>She says something in front of your word: {notWord}, “not”.</>
              ) : (
                <>Her word was inside yours. So {notWord} in front means “not”.</>
              )
            }
          >
            {visit.hasMissed ? "Here is the difference." : "You understood both of them."}
          </Title>
        </div>
        <div className={cn(cardClassName, "mt-4 divide-y divide-border")}>
          {(["spicy", "mild"] as const).map((soup) => (
            <div key={soup} className="flex items-center gap-4 py-4 compact:py-2.5">
              <SoupPicture soup={soup} className="h-14 w-17 shrink-0 rounded-[18px]" />
              <div className="flex min-w-0 flex-1 justify-end">
                <div className="w-44 max-w-full">
                  <WordsThatSound
                    said={lines.soup(soup, "female")}
                    isSaidFirst={soup === "mild"}
                    largest={40}
                    hasMeanings
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="px-6 pt-4 text-ui-note text-balance">
          The line under a word is the voice, going up or down. Each way has a colour.
        </p>
      </PlainMiddle>
      <TalkFoot form="step" go="Hear what she asks you" onEvent={() => send({ type: "go" })} />
    </>
  );
}

/** Her question about the Learner's soup, which they answer with the word that they know. */
export function SheAsks() {
  const { visit, lines, voice, send, onOtherSoup, onHeardNothing } = useVisitNow();
  const yours = visit.soup ?? "spicy";
  const own = useVisitLine(lines.soup(yours, "female"));
  const { isItSpicy } = lines;
  const question = useVisitLine(isItSpicy, { isSaidFirst: true });
  const { wrong } = visit;
  const { say } = question;

  useEffect(() => {
    if (wrong === null || !isSoup(wrong)) return;
    say([{ line: lines.soup(wrong, "female").line, speed: "usual" }]);
  }, [wrong]);

  return (
    <PlainMiddle
      below={
        <div className="flex flex-col gap-3">
          {wrong === null && (
            <LetterHint letter="p">With a puff of air, as in the English “pot”.</LetterHint>
          )}
          <SoupAnswers
            hasEnglish={wrong !== null}
            tapped={wrong}
            onChoose={(choice) => send({ type: "choose", choice })}
          />
        </div>
      }
    >
      <OwnSoup soup={yours} isSmall>
        {!voice.isOff && <LinePlay isPlaying={own.isPlaying} onPress={own.toggle} surface="card" />}
        <div className="min-w-0 flex-1">
          {voice.isWritten ? (
            <TalkWords line={lines.soup(yours, "female").line} ride={own.ride} largest={24} />
          ) : (
            <VoiceWave line={lines.soup(yours, "female").line} {...own} clock={voice.clock} />
          )}
        </div>
        {wrong === null ? (
          !voice.isOff && <WordLink onPress={onHeardNothing}>I heard nothing</WordLink>
        ) : (
          <WordLink onPress={onOtherSoup}>Other soup</WordLink>
        )}
      </OwnSoup>
      <div className={cn(cardClassName, "mt-4 flex items-center gap-3 py-3.5")}>
        {!voice.isOff && (
          <LinePlay isPlaying={question.isPlaying} onPress={question.toggle} surface="card" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-ui-note text-muted-foreground">She</p>
          {voice.isWritten || question.hasFailed ? (
            <TalkWords line={isItSpicy.line} ride={question.ride} largest={28} least={19} />
          ) : (
            <VoiceWave
              line={isItSpicy.line}
              {...question}
              clock={voice.clock}
              marked={{ from: placeOfSpicy, to: placeOfSpicy + 1 }}
            />
          )}
          <p className={heardType}>{isItSpicy.meaning}</p>
        </div>
        {!voice.isOff && (
          <button
            type="button"
            aria-label="Slower"
            onClick={() => question.say([{ line: isItSpicy.line, speed: "slow" }])}
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted touch-control"
          >
            <TalkIcon name="slower" className="size-6" />
          </button>
        )}
      </div>
      <div className="px-6 pt-5 compact:pt-3" role={wrong === null ? undefined : "status"}>
        {wrong === null ? (
          <Title note="Say your answer, aloud or in your head. Then tap it.">
            {yours === "spicy"
              ? "Your word is in her question."
              : "You know a word in her question."}
          </Title>
        ) : (
          <Title note="Look at your soup once more. What do you tell her?">
            {`That says: ${soupWords[otherSoup(yours)].toLowerCase()}.`}
          </Title>
        )}
      </div>
    </PlainMiddle>
  );
}

const placeOfSpicy = 2;

export interface SoupAnswersProps {
  /** Before a wrong tap nothing says what they mean, unless they are new to the Learner. */
  hasEnglish: boolean;
  tapped: string | null;
  onChoose: (soup: string) => void;
}

/** *pèt* and *mâi pèt* as two answers. A tap says the word that was tapped. */
export function SoupAnswers({ hasEnglish, tapped, onChoose }: SoupAnswersProps) {
  const { lines } = useVisitNow();
  return (
    <AnswerCards
      onChoose={onChoose}
      cards={(["spicy", "mild"] as const).map((soup) => {
        const { line } = lines.soup(soup, "female");
        return {
          id: soup,
          line,
          ...(hasEnglish && { note: soupWords[soup].toLowerCase() }),
          ...(!hasEnglish && { name: lineName(line) }),
          isTapped: tapped === soup,
        };
      })}
    />
  );
}

/** "She asked in Thai, and you answered." */
export function YouAnswered() {
  const { visit, lines, send } = useVisitNow();
  const yours = visit.soup ?? "spicy";
  const { isItSpicy } = lines;
  const asks = lines.word(isItSpicy, placeOfAsking);
  const spicy = lines.word(isItSpicy, placeOfSpicy);
  const notSpicy = lines.soup("mild", "female");
  const not = lines.word(notSpicy, 0);
  return (
    <>
      <PlainMiddle below={null}>
        <div className={cn(cardClassName, "mx-3 px-3 py-2.5 compact:py-1.5")}>
          <div className="flex items-baseline gap-x-2 pb-1">
            <p className="text-ui-note text-muted-foreground">She</p>
            <p className="text-ui-note">{isItSpicy.meaning}</p>
          </div>
          <WordsThatSound said={isItSpicy} hasPlay largest={22} least={16} />
        </div>
        <div className="mt-2.5 mr-4 ml-14 rounded-[26px] bg-secondary px-4 py-2.5 text-secondary-foreground compact:mt-1.5 compact:py-1.5">
          <div className="flex items-baseline gap-x-2 pb-1">
            <p className="text-ui-note">You</p>
            <p className="text-ui-note">{yours === "spicy" ? "Yes, it is." : "No, it isn't."}</p>
          </div>
          <WordsThatSound
            said={lines.soup(yours, "female")}
            hasPlay
            isSaidFirst
            largest={22}
            least={16}
          />
        </div>
        <div className="px-6 pt-5 compact:pt-3">
          <Title
            note={
              yours === "spicy" ? (
                "To say yes, you say her word again."
              ) : (
                <>For yes, you say her word: {spicy && <ThaiWord word={spicy} />}.</>
              )
            }
          >
            She asked in Thai, and you answered.
          </Title>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2.5 px-4 pt-4 pb-2 compact:pt-2.5">
          {asks !== undefined && (
            <ToneWord said={isItSpicy} word={asks}>
              goes up. After the word, it asks.
            </ToneWord>
          )}
          {not !== undefined && (
            <ToneWord said={notSpicy} word={not}>
              falls. In front of the word, it says no.
            </ToneWord>
          )}
        </div>
      </PlainMiddle>
      <TalkFoot form="step" go="Meet somebody to talk to" onEvent={() => send({ type: "go" })} />
    </>
  );
}

const placeOfAsking = 3;

interface ToneWordProps {
  said: VisitLine;
  word: NonNullable<ReturnType<ReturnType<typeof useVisitNow>["lines"]["word"]>>;
  children: string;
}

function ToneWord({ said, word, children }: ToneWordProps) {
  return (
    <div className="rounded-3xl bg-card px-4 py-3 text-card-foreground compact:py-2">
      <TalkWords line={wordAlone(said, word)} largest={useLowPhone() ? 22 : 28} isAsWideAsItself />
      <p className="text-ui-note text-balance">{children}</p>
    </div>
  );
}
