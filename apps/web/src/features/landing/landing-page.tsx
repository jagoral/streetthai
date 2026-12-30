import type { TopicLine, Voice } from "@streetthai/content";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { flushSync } from "react-dom";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { LogoMark } from "../../components/logo-mark.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { paintAroundPage } from "../../components/theme-provider.tsx";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import type { LandingContent } from "./landing-content.ts";
import { type LandingAccountWay, landingClassName, LegalLinks } from "./landing-frame.tsx";
import {
  lineFinder,
  saidWith,
  samplesOf,
  type StreetContent,
  type TopicSamples,
} from "./street/street-content.ts";
import {
  loadStreetFilm,
  type LoadStreetFilm,
  type StreetChoice,
  type StreetFilm,
} from "./street/street-film.ts";
import { newlySeenStreet, type RememberedStreet } from "./street/remembered.ts";
import { SoundButton } from "./street/sound-button.tsx";
import { StreetFoot, StreetQuestions } from "./street/street-questions.tsx";
import { Lines, StreetScenes } from "./street/street-scenes.tsx";
import { countedWords, freePhrasesNote, streetWords } from "./street/street-words.ts";
import { FirstGlass } from "./street/first-glass.tsx";
import { TopicList } from "./street/topic-list.tsx";

export interface LandingPageProps {
  content: LandingContent;
  street: StreetContent | undefined;
  audio: AudioPlayer;
  onStart: (from: StartPlace) => void;
  /** The way back into a conversation that was left before its end. */
  resume?: Resume | undefined;
  startRefs?: StartRefs | undefined;
  /** Whether the app has taken the page over. */
  isLive?: boolean;
  /** The way in for somebody who has an account. */
  account?: LandingAccountWay | undefined;
  /** Tells whether Start was pressed before the app ran. The page asks once, as soon as it is live. */
  takeEarly?: (() => boolean) | undefined;
  loadFilm?: LoadStreetFilm;
  /** Loads one phrase of each Topic. */
  loadTopicLines: () => Promise<readonly TopicLine[]>;
  remembered?: RememberedStreet | undefined;
}

export type StartPlace = "first" | "bar" | "last";

export type StartRefs = Readonly<Record<StartPlace, Ref<HTMLButtonElement>>>;

export interface Resume {
  /** What the button says, such as "Go on to your lines". */
  readonly label: string;
  readonly startAgain: string;
  readonly onResume: (from: StartPlace) => void;
  readonly onStartAgain: () => void;
}

export function LandingPage({
  content,
  street,
  audio,
  onStart,
  resume,
  startRefs,
  isLive = true,
  account,
  takeEarly,
  loadFilm,
  loadTopicLines,
  remembered,
}: LandingPageProps) {
  const act = resume?.onResume ?? onStart;
  const hasTakenEarly = useRef(false);
  useEffect(() => {
    if (!isLive || hasTakenEarly.current) return;
    hasTakenEarly.current = true;
    if (takeEarly?.() === true) act("first");
  }, [act, isLive, takeEarly]);

  const first = (
    <FirstStart
      freePhrases={content.freePhrases}
      onAct={() => act("first")}
      resume={resume}
      startRef={startRefs?.first}
      account={account}
    />
  );
  if (street === undefined) return <PlainPage account={account}>{first}</PlainPage>;
  return (
    <StreetPage
      street={street}
      freePhrases={content.freePhrases}
      audio={audio}
      onAct={act}
      startRefs={startRefs}
      label={resume?.label ?? streetWords.start}
      shortLabel={resume === undefined ? streetWords.start : streetWords.goOn}
      account={account}
      isLive={isLive}
      first={first}
      loadFilm={loadFilm}
      loadTopicLines={loadTopicLines}
      remembered={remembered}
    />
  );
}

interface StreetPageProps extends Pick<
  LandingPageProps,
  "audio" | "account" | "startRefs" | "loadTopicLines" | "remembered"
> {
  street: StreetContent;
  freePhrases: number;
  onAct: (from: StartPlace) => void;
  label: string;
  shortLabel: string;
  isLive: boolean;
  first: ReactNode;
  loadFilm: LoadStreetFilm | undefined;
}

function StreetPage({
  street,
  freePhrases,
  audio,
  onAct,
  startRefs,
  label,
  shortLabel,
  account,
  isLive,
  first,
  loadFilm = loadStreetFilm,
  loadTopicLines,
  remembered,
}: StreetPageProps) {
  const page = useRef<HTMLDivElement>(null);
  const film = useRef<StreetFilm>(undefined);
  const [memory] = useState(() => remembered ?? newlySeenStreet());
  const [choice, setChoice] = useState<StreetChoice>(memory.choice);
  const newest = useRef(choice);
  const [samples, setSamples] = useState<TopicSamples>(memory.samples);
  const [hasFilm, setHasFilm] = useState(false);
  const [isSoundOn, setIsSoundOn] = useState(memory.isSoundOn);
  const [hasTrouble, setHasTrouble] = useState(false);
  const later = hasFilm ? startRefs : undefined;
  const words = countedWords(street, freePhrases);

  useEffect(() => {
    if (!isLive) return undefined;
    paintAroundPage();
    return paintAroundPage;
  }, [isLive]);

  useEffect(() => {
    if (!isLive) return undefined;
    let isHere = true;
    void Promise.all([loadFilm(), loadTopicLines().then(samplesOf, () => memory.samples)])
      .then(([startFilm, loaded]) => {
        if (!isHere || page.current === null) return;
        memory.samples = loaded;
        flushSync(() => setSamples(loaded));
        film.current = startFilm({
          page: page.current,
          street,
          samples: loaded,
          choice: newest.current,
          audio,
          isStill: prefersReducedMotion(),
          isSoundOn: memory.isSoundOn,
          onSound(isOn) {
            memory.isSoundOn = isOn;
            setIsSoundOn(isOn);
          },
          onTrouble: setHasTrouble,
          onTopic: chooseTopic,
        });
        film.current.follow(newest.current);
        setHasFilm(true);
      })
      .catch(() => page.current?.classList.add("is-without-film"));
    return () => {
      isHere = false;
      film.current?.end();
      film.current = undefined;
    };
  }, [audio, isLive, loadFilm, loadTopicLines, memory, street]);

  useEffect(() => {
    if (!hasTrouble) return undefined;
    const over = setTimeout(() => setHasTrouble(false), troubleStays);
    return () => clearTimeout(over);
  }, [hasTrouble]);

  useLayoutEffect(() => {
    newest.current = choice;
    memory.choice = choice;
    film.current?.follow(choice);
  }, [choice, memory]);

  const say = useCallback(
    (button: HTMLElement): void => {
      if (film.current !== undefined) return film.current.say(button);
      const said =
        button.querySelector<HTMLElement>("[data-line]") ??
        button.parentElement?.querySelector<HTMLElement>("[data-line]");
      const id = said?.dataset["line"];
      const line = lineFinder(street, samples)(id);
      if (line === undefined) return;
      setHasTrouble(false);
      audio.play(saidWith(line, newest.current.voice).clip.url).catch(() => setHasTrouble(true));
    },
    [audio, samples, street],
  );

  function chooseTopic(topicAt: number): void {
    flushSync(() => setChoice((last) => (last.topicAt === topicAt ? last : { ...last, topicAt })));
  }

  function sayTopic(topicAt: number): void {
    chooseTopic(topicAt);
    film.current?.sayTopic();
  }

  function changeWordThenSay(button: HTMLElement, voice: Voice): void {
    const place = button.closest<HTMLElement>(".say, .scene");
    const line = place?.querySelector<HTMLElement>(".say-it, button.say");
    flushSync(() => setChoice((last) => ({ ...last, voice })));
    if (line !== undefined && line !== null) say(line);
  }

  return (
    <div ref={page} data-slot="landing" data-always-light="" className="street light">
      <header id="street-bar">
        <a
          className="logo"
          href="/"
          aria-label="StreetThai, top of the page"
          onClick={(event) => {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: "instant" });
          }}
        >
          <LogoMark />
          StreetThai
        </a>
        {hasFilm && (
          <SoundButton
            isOn={isSoundOn}
            onTurn={() => film.current?.turnSound(isSoundOn !== true)}
          />
        )}
        {account !== undefined && account.status === undefined && (
          <button ref={account.ref} type="button" className="sign-in" onClick={account.onSignIn}>
            Sign in
          </button>
        )}
        <button
          ref={later?.bar}
          type="button"
          className="small-start is-away"
          aria-label={label}
          data-early="start"
          onClick={() => onAct("bar")}
        >
          {shortLabel}
        </button>
      </header>
      <main>
        <div id="street-film">
          <div id="street-stage">
            <FirstGlass />
            <div id="street-world" className="street-world" aria-hidden="true" />
            <StreetScenes
              street={street}
              samples={samples}
              words={words}
              choice={choice}
              onSay={say}
              onChangeWord={changeWordThenSay}
              onAnswer={(answer) => setChoice((last) => ({ ...last, answer }))}
              onSayTopic={sayTopic}
              onGoTo={(place, button) => {
                film.current?.goTo(place);
                say(button);
              }}
              first={first}
              last={
                <StartButton onAct={() => onAct("last")} label={label} buttonRef={later?.last} />
              }
            />
          </div>
        </div>
        <TopicList
          topics={street.topics}
          samples={samples}
          voice={choice.voice}
          isLive={isLive}
          words={words}
          onSay={say}
        />
        <StreetQuestions words={words} />
      </main>
      {hasTrouble && (
        <div className="trouble">
          <ClipError playback={{ status: "failed" }} />
        </div>
      )}
      <StreetFoot />
    </div>
  );
}

interface FirstStartProps extends Pick<LandingPageProps, "resume" | "account"> {
  startRef: Ref<HTMLButtonElement> | undefined;
  freePhrases: number;
  onAct: () => void;
}

function FirstStart({ freePhrases, onAct, resume, startRef, account }: FirstStartProps) {
  const status = account?.status;
  const isNew = resume === undefined && status === undefined;
  return (
    <div className={cn("start-part", !isNew && "comes-back")}>
      <p className={cn("lead", status === undefined && "pitch")}>
        {status === undefined || account === undefined ? (
          <>
            {streetWords.what} <span className="wide-only">{streetWords.examples}</span>
          </>
        ) : (
          <>
            {status.text}
            {status.afterLink !== undefined && (
              <>
                {" "}
                <button
                  ref={account.ref}
                  type="button"
                  className="in-text"
                  onClick={account.onSignIn}
                >
                  Sign in
                </button>{" "}
                {status.afterLink}
              </>
            )}
          </>
        )}
      </p>
      <div className="start-row">
        <StartButton
          onAct={onAct}
          label={resume?.label ?? streetWords.start}
          note={isNew ? freePhrasesNote(freePhrases).join(" ") : undefined}
          buttonRef={startRef}
        />
        {resume === undefined ? (
          status === undefined && (
            <span className="note wide-only">
              <Lines of={freePhrasesNote(freePhrases)} isLoose />
            </span>
          )
        ) : (
          <button type="button" className="start-again" onClick={resume.onStartAgain}>
            {resume.startAgain}
          </button>
        )}
      </div>
      <noscript>
        <p className="note">StreetThai needs JavaScript to play the phrases.</p>
      </noscript>
    </div>
  );
}

interface StartButtonProps {
  onAct: () => void;
  label: string;
  note?: string | undefined;
  buttonRef?: Ref<HTMLButtonElement> | undefined;
}

function StartButton({ onAct, label, note, buttonRef }: StartButtonProps) {
  return (
    <button ref={buttonRef} type="button" className="start" data-early="start" onClick={onAct}>
      {label}
      {note !== undefined && <small> {note}</small>}
    </button>
  );
}

interface PlainPageProps extends Pick<LandingPageProps, "account"> {
  children: ReactNode;
}

function PlainPage({ account, children }: PlainPageProps) {
  return (
    <main data-slot="landing" className={cn("street is-plain", landingClassName)}>
      <header className="flex h-13 shrink-0 items-center justify-between lg:h-22">
        <span className="logo">
          <LogoMark />
          StreetThai
        </span>
        {account !== undefined && account.status === undefined && (
          <button ref={account.ref} type="button" className="sign-in" onClick={account.onSignIn}>
            Sign in
          </button>
        )}
      </header>
      <h1 className="large-title">
        <Lines of={streetWords.title} isLoose />
      </h1>
      {children}
      <span className="flex-1" />
      <LegalLinks className="flex flex-wrap justify-center gap-x-4.5 text-ui-sm lg:justify-start" />
    </main>
  );
}

const troubleStays = 6000;
