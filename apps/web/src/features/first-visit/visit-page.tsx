import type { Voice } from "@streetthai/content";
import {
  Fragment,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { keyOf } from "../../audio/kept-clips.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { Place, type PlacePicture } from "../daily-talk/place.tsx";
import { view, type PlaceView } from "../daily-talk/place-view.ts";
import { SoundSheet } from "../daily-talk/sound-sheet.tsx";
import { LeaveButton, SoundPill, TalkBar, type TalkBarProps } from "../daily-talk/talk-bar.tsx";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { TalkScreen } from "../daily-talk/talk-screen.tsx";
import { useTalkVoice } from "../daily-talk/talk-voice.ts";
import { wall } from "../talk-page/scenes.ts";
import { useOwnPress } from "../talk-page/use-own-press.ts";
import { useScreenFocus } from "../talk-page/use-screen-focus.ts";
import {
  BeforeTalk,
  FallsOrRises,
  FindNotYet,
  HearAgain,
  LineForPloy,
  PoliteWordQuestion,
} from "./desk-screens.tsx";
import { FindSound } from "./find-sound.tsx";
import { PlainBar, PlainScreen, WordLink } from "./plain-screen.tsx";
import { BothWords, SheAsks, TheirOrder, YouAnswered, YourWord } from "./soup-screens.tsx";
import {
  AnswerByChoice,
  AnswerPloy,
  BuySoup,
  HasSheEaten,
  HerWord,
  HowDoesSheKnow,
  OnTheStairs,
  SayHello,
  SayThanks,
  ThanksFromMemory,
  TheBanana,
  WasItGood,
  WholeAnswer,
  WholeTalk,
} from "./talk-screens.tsx";
import { useVisit, type VisitSource } from "./use-visit.ts";
import { useVisitBack } from "./use-visit-back.ts";
import { clipsOfVisit, type VisitLines } from "./visit-lines.ts";
import { VisitProvider } from "./visit-now.ts";
import {
  comeBack,
  linesForPloy,
  startAfterOldApp,
  startVisit,
  visitSteps,
  withWhatCameAlong,
  type FirstVisit,
  type KnownBefore,
  type Soup,
  type VisitEvent,
  type VisitStep,
} from "./visit-run.ts";

/** What the two bowls can ask of the visit, which loads after them. */
export interface VisitStart {
  /** Call it in the tap: the voice begins in it. */
  readonly choose: (soup: Soup) => void;
  readonly openSound: () => void;
}

export interface VisitPageProps extends VisitSource {
  readonly lines: VisitLines;
  readonly audio: AudioPlayer;
  readonly clock?: TalkClock;
  readonly hasSignal: boolean;
  readonly before: KnownBefore;
  /** Marks that somebody has gone past the landing page. */
  readonly onStart: () => void;
  /** Whether a screen of the visit stands over the two bowls now. */
  readonly onOpenChange: (isOpen: boolean) => void;
  /** Whether the two bowls say that the sound is off. */
  readonly onSoundOffChange: (isSoundOff: boolean) => void;
  /** To *Today*, by the cross and at the end. */
  readonly onLeave: () => void;
  readonly start: Ref<VisitStart>;
}

/** The first visit from the tap on a soup until "Go inside". */
export function VisitPage(props: VisitPageProps) {
  const { dailyTalk, lines, audio, clock, polite, hasSignal, before } = props;
  const { onStart, onOpenChange, onSoundOffChange, onLeave, start } = props;
  const { firstVisit, switches, lettersTold, clips } = dailyTalk;
  const { visit, now, send: change } = useVisit(props);
  const voice = useTalkVoice(audio, switches, clock);
  const neverSpeaks = useDeviceSwitch(switches.neverSpeak);
  const [canTalk, setCanTalk] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [findsSound, setFindsSound] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isAtSoups, setIsAtSoups] = useState(!before.hasLearned && visit === undefined);
  const middle = useRef<HTMLDivElement>(null);
  const { onPointerDownCapture, isStray } = useOwnPress(
    visit && `${keyOfScreen(visit)}-${findsSound}`,
    voice.clock,
  );

  const back = useVisitBack<FirstVisit | "soups">(
    useCallback(
      (to) => {
        const current = firstVisit.read();
        if (to === "soups") {
          setIsAtSoups(true);
          return true;
        }
        if (current === undefined || !isBeforeTalk(current.step)) return false;
        firstVisit.save({ ...to, linesReady: current.linesReady, said: current.said });
        return true;
      },
      [firstVisit],
    ),
    onLeave,
  );

  useLayoutEffect(() => {
    if (dailyTalk.talksDone.nextEvening() > 1) {
      back.leave();
      return;
    }
    const stored = firstVisit.read();
    const kept = stored && withWhatCameAlong(stored, before);
    if (kept !== undefined) firstVisit.save(comeBack(kept, now()));
    else if (before.hasLearned) firstVisit.save(startAfterOldApp(before.knows, now().day));
    setIsReady(true);
  }, []);

  const isOpen = !isAtSoups;
  const isPutAway = isReady && isOpen && visit === undefined;
  useEffect(() => {
    if (isPutAway) back.leave();
  }, [isPutAway]);
  useLayoutEffect(() => onOpenChange(isOpen), [isOpen, onOpenChange]);
  useLayoutEffect(() => onSoundOffChange(voice.isOff), [onSoundOffChange, voice.isOff]);

  const soup = visit?.soup ?? null;
  const clipsAhead = useMemo(() => clipsOfVisit(lines, soup, polite), [lines, polite, soup]);
  useEffect(() => {
    if (!hasSignal) return;
    if (isAtSoups) {
      for (const one of ["spicy", "mild"] as const) load(lines.soup(one, "female").line.clip?.url);
      load(lines.soup("spicy", "male").line.clip?.url);
      return;
    }
    void clips.need(clipsAhead);
    for (const url of clipsAhead) load(url);

    function load(url: string | undefined): void {
      if (url !== undefined) void audio.load(url);
    }
  }, [audio, clips, clipsAhead, hasSignal, isAtSoups, lines]);

  useImperativeHandle(start, () => ({
    choose(chosen) {
      const url = lines.soup(chosen, "female").line.clip?.url;
      if (!voice.isOff && url !== undefined) {
        audio.prepare(url, { playbackRate: 1 });
      }
      onStart();
      back.goDeeper("soups");
      firstVisit.save(startVisit(chosen, now().day, firstVisit.read()));
      setIsAtSoups(false);
    },
    openSound: () => setIsSheetOpen(true),
  }));

  const screen = `${visit?.step}-${visit?.hearsAgain}-${visit?.wrong}-${findsSound}`;
  const { focus } = useScreenFocus(middle, screen, isOpen && (voice.isOff || !speaksFirst(visit)));

  function send(event: VisitEvent): void {
    const left = firstVisit.read();
    if (left?.step === "done") {
      back.leave();
      return;
    }
    const next = change(event);
    if (left === undefined || next === undefined || next.step === left.step) return;
    if (next.step === "done") back.leave();
    else if (isBeforeTalk(next.step)) back.goDeeper(left);
  }

  const sheet = (
    <SoundSheet
      isOpen={isSheetOpen}
      onOpenChange={setIsSheetOpen}
      switches={switches}
      canTalk={canTalk}
      onCanTalkChange={setCanTalk}
      {...(isOpen && {
        onHearNothing() {
          setIsSheetOpen(false);
          setFindsSound(true);
        },
      })}
    />
  );
  if (!isOpen || !isReady || visit === undefined) return sheet;

  const body = findsSound ? (
    <FindSound
      onBack={(how) => {
        if (how === "reads") switches.soundOff.set(true);
        setFindsSound(false);
      }}
    />
  ) : visit.hearsAgain ? (
    <HearAgain />
  ) : (
    screens[visit.step]
  );
  const shot = shotOf(visit);
  return (
    <VisitProvider
      value={{
        visit,
        lines,
        voice,
        own: polite ?? firstVoice,
        lettersTold,
        speaking: neverSpeaks ? "never" : canTalk ? "aloud" : "quietly",
        hasSignal,
        send,
        onCanTalk: setCanTalk,
        onOtherSoup() {
          if (!back.toFirst()) setIsAtSoups(true);
        },
        onHeardNothing: () => setFindsSound(true),
        onHeard: focus,
      }}
    >
      <div
        ref={middle}
        data-slot="first-visit"
        data-step={visit.step}
        data-recordings-ahead={new Set(clipsAhead.map(keyOf)).size}
        className="contents"
        onPointerDownCapture={onPointerDownCapture}
        onClickCapture={isStray}
      >
        {shot === undefined ? (
          <PlainScreen name={visit.step}>
            <PlainTop
              step={visit.step}
              isSoundOff={voice.isOff}
              onLeave={back.leave}
              onSound={() => setIsSheetOpen(true)}
              onHeardNothing={findsSound ? undefined : () => setFindsSound(true)}
            />
            <Fragment key={visit.step}>{body}</Fragment>
          </PlainScreen>
        ) : (
          <TalkScreen ground={shot.ground}>
            <Place picture={shot.picture} view={shot.view}>
              <TalkBar
                progress={progressOf(visit)}
                isSoundOff={voice.isOff}
                onEvent={({ type }) => (type === "leave" ? back.leave() : setIsSheetOpen(true))}
              />
            </Place>
            <Fragment key={keyOfScreen(visit)}>{body}</Fragment>
          </TalkScreen>
        )}
      </div>
      {sheet}
    </VisitProvider>
  );
}

const firstVoice: Voice = "female";

/** "Has she eaten?" and its answer are one screen, so that her card stays. So is the last one until *Today* is there. */
const sameScreens: Partial<Record<VisitStep, VisitStep>> = {
  "she-has": "has-she-eaten",
  done: "go-inside",
};

function keyOfScreen({ step, hearsAgain }: FirstVisit): string {
  if (hearsAgain) return "again";
  return sameScreens[step] ?? step;
}

const screens: Readonly<Record<VisitStep, ReactNode>> = {
  "your-word": <YourWord />,
  "her-order": <TheirOrder />,
  "his-order": <TheirOrder />,
  written: <BothWords />,
  "she-asks": <SheAsks />,
  "you-answered": <YouAnswered />,
  "before-talk": <BeforeTalk />,
  "polite-word": <PoliteWordQuestion />,
  "say-hello": <LineForPloy />,
  "find-not-yet": <FindNotYet />,
  "say-not-yet": <LineForPloy />,
  "falls-or-rises": <FallsOrRises />,
  "say-and-you": <LineForPloy />,
  hello: <SayHello />,
  "answer-her": <AnswerPloy />,
  "has-she-eaten": <HasSheEaten />,
  "she-has": <HasSheEaten />,
  banana: <TheBanana />,
  "say-thanks": <SayThanks />,
  "thanks-from-memory": <ThanksFromMemory />,
  "whole-talk": <WholeTalk />,
  "buy-soup": <BuySoup />,
  stairs: <OnTheStairs />,
  "stairs-by-ear": <AnswerByChoice />,
  "whole-answer": <WholeAnswer />,
  "her-word": <HerWord />,
  "was-it-good": <WasItGood />,
  "go-inside": <HowDoesSheKnow />,
  done: <HowDoesSheKnow />,
};

function isBeforeTalk(step: VisitStep): boolean {
  return visitSteps.indexOf(step) < visitSteps.indexOf("hello");
}

/** A voice comes first there, and the focus waits for it. */
function speaksFirst(visit: FirstVisit | undefined): boolean {
  return visit !== undefined && !silentSteps.has(visit.step);
}

const silentSteps: ReadonlySet<VisitStep> = new Set([
  "before-talk",
  "hello",
  "whole-talk",
  "buy-soup",
  "was-it-good",
]);

interface PlainTopProps {
  step: VisitStep;
  isSoundOff: boolean;
  onLeave: () => void;
  onSound: () => void;
  onHeardNothing: (() => void) | undefined;
}

/** Over the own soup the way to "Sound" stands on its picture, and at the top of the other screens. */
function PlainTop({ step, isSoundOff, onLeave, onSound, onHeardNothing }: PlainTopProps) {
  const isOnPicture = onHeardNothing !== undefined && (step === "your-word" || step === "she-asks");
  const asks = step === "her-order" || step === "his-order";
  return (
    <PlainBar className={isOnPicture ? "relative z-20 -mb-17.5 justify-end" : ""}>
      {step === "whole-talk" && <LeaveButton onPress={onLeave} />}
      <SoundPill isSoundOff={isSoundOff} onPress={onSound} />
      {asks && !isSoundOff && onHeardNothing !== undefined && (
        <WordLink onPress={onHeardNothing}>I heard nothing</WordLink>
      )}
    </PlainBar>
  );
}

function progressOf(visit: FirstVisit): TalkBarProps["progress"] {
  if (!isBeforeTalk(visit.step) || visit.step === "before-talk") return undefined;
  const { all, ready } = linesForPloy(visit);
  return all.length === 0 ? undefined : { step: ready.length, of: all.length };
}

interface VisitShot {
  readonly picture: PlacePicture;
  readonly view: PlaceView;
  readonly ground: "desk" | "stairs";
}

const desk = { street: "ploy/desk" } as const;
const onStairs = wall.pictureWith({}, "asleep");

const views = {
  desk: view(1.35, 0.66, 0.36),
  /** While a line is learned the words need the room. */
  strip: view(1, 0.5, 0.62, 165),
  ploy: view(2, 0.86, 0.5),
  banana: { ...view(2.2, 0.1, 0.71, 300), isWhole: true },
  stairs: view(1, 0.36, 0.5),
} as const;

/** What stands over the words. The first minute has no place, and the whole talk needs all the room. */
function shotOf({ step, hearsAgain }: FirstVisit): VisitShot | undefined {
  const at = visitSteps.indexOf(step);
  if (at < visitSteps.indexOf("before-talk")) return undefined;
  if (step === "whole-talk") return undefined;
  if (at > visitSteps.indexOf("whole-talk")) {
    return { picture: onStairs, view: views.stairs, ground: "stairs" };
  }
  const ground = "desk";
  if (step === "before-talk" || step === "hello") {
    return { picture: desk, view: views.desk, ground };
  }
  if (hearsAgain || at < visitSteps.indexOf("hello")) {
    return { picture: desk, view: views.strip, ground };
  }
  const isBanana = step === "banana" || step === "say-thanks" || step === "thanks-from-memory";
  return { picture: desk, view: isBanana ? views.banana : views.ploy, ground };
}
