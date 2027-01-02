import type { Moment } from "@streetthai/talk";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { useTable } from "../acts/use-acting.ts";
import { Place } from "../daily-talk/place.tsx";
import { SoundSheet } from "../daily-talk/sound-sheet.tsx";
import { TalkBar } from "../daily-talk/talk-bar.tsx";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { TalkScreen } from "../daily-talk/talk-screen.tsx";
import { useTalkVoice, type TalkVoice } from "../daily-talk/talk-voice.ts";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";
import { AgainBody } from "./again-body.tsx";
import { shotOf, type Shot } from "./camera.ts";
import { ChoiceBody } from "./choice-body.tsx";
import { DayBody } from "./day-body.tsx";
import { DoneBody } from "./done-body.tsx";
import { lineActs } from "./line-acts.ts";
import { LineBody } from "./line-body.tsx";
import { EnvelopeCard } from "./night.tsx";
import {
  bigTalkInDays,
  bigTalkNamed,
  pictureOf,
  sceneAt,
  wall,
  type BigTalkNamed,
  type StoryNow,
} from "./scenes.ts";
import { SilentPhoneBody } from "./silent-phone-body.tsx";
import { TalkNowProvider, type TalkNow } from "./talk-now.ts";
import { StoryBody } from "./story-body.tsx";
import { TodayBody } from "./today-body.tsx";
import { TurnBody, type Turn } from "./turn-body.tsx";
import { inSentence } from "../daily-talk/talk-text.ts";
import { voicesOf } from "./turn-words.ts";
import { useMoreContrast } from "./use-more-contrast.ts";
import { useOwnPress } from "./use-own-press.ts";
import { useTalk, type Talk, type TalkSource } from "./use-talk.ts";
import { WholeTalkBody } from "./whole-talk-body.tsx";

export interface TalkPageProps extends TalkSource {
  readonly audio: AudioPlayer;
  readonly clock?: TalkClock;
  /** A whole talk that the Learner would like to have again. Without it, or with one that nobody knows, it is today's talk. */
  readonly talkAgain?: string | undefined;
  /** The cross on *Today*. In the middle of a talk it only goes back there. */
  readonly onLeave: () => void;
}

/** The Daily Talk over the whole screen, from "Start" to "Done for now". */
export function TalkPage({ onLeave, clock, talkAgain, ...source }: TalkPageProps) {
  const talk = useTalk(source);
  const [sounds, setSounds] = useState(0);
  const count = useCallback((isSounding: boolean) => {
    setSounds((now) => now + (isSounding ? 1 : -1));
  }, []);
  const voice = useTalkVoice(source.audio, source.dailyTalk.switches, clock, count);
  return talk === undefined ? (
    <TalkScreen ground="stairs">
      <h1 aria-busy="true" className="sr-only">
        Today
      </h1>
    </TalkScreen>
  ) : (
    <OpenPage
      talk={talk}
      voice={voice}
      isVoiceHeard={sounds > 0}
      switches={source.dailyTalk.switches}
      talkAgain={talkAgain}
      onLeave={onLeave}
    />
  );
}

interface OpenPageProps extends Pick<TalkPageProps, "talkAgain" | "onLeave"> {
  talk: Talk;
  voice: TalkVoice;
  isVoiceHeard: boolean;
  switches: TalkSource["dailyTalk"]["switches"];
}

const MangoTable = lazy(async () => ({
  default: (await import("../acts/mango-table.tsx")).MangoTable,
}));

interface VisitOnPage {
  readonly isOpen: boolean;
  readonly canTalk: boolean;
  readonly hasAskedForSound: boolean;
  /** "You told Ploy: Not yet.", on the screen to which somebody came back. */
  readonly before?: { readonly at: number; readonly text: string } | undefined;
}

const beforeStart: VisitOnPage = { isOpen: false, canTalk: true, hasAskedForSound: false };

function OpenPage({ talk, voice, isVoiceHeard, switches, talkAgain, onLeave }: OpenPageProps) {
  const [visit, setVisit] = useState(beforeStart);
  const [again, setAgain] = useState(() => bigTalkNamed(talkAgain));
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [silentInRow, setSilentInRow] = useState(0);
  const change = (next: Partial<VisitOnPage>) => setVisit((now) => ({ ...now, ...next }));
  const bar = (progress: Moment["step"] | undefined, leave: () => void) => (
    <TalkBar
      progress={progress && { step: progress.at, of: progress.of }}
      isSoundOff={voice.isOff}
      onEvent={({ type }) => (type === "leave" ? leave() : setIsSheetOpen(true))}
    />
  );
  const hear = useCallback(({ hasFailed }: LineEnd) => {
    setSilentInRow((now) => (hasFailed ? now + 1 : 0));
  }, []);
  const isSoundMissing = silentInRow >= 3;
  const isDone = talk.moment?.kind === "done";
  const open = (isNew: boolean) =>
    setVisit((now) => ({
      ...(isNew ? beforeStart : now),
      isOpen: true,
      before: isNew ? undefined : whatWasBefore(talk),
    }));
  return (
    <>
      {visit.isOpen && talk.moment !== undefined ? (
        <RunningTalk
          talk={talk}
          moment={talk.moment}
          voice={voice}
          isVoiceHeard={isVoiceHeard}
          switches={switches}
          visit={visit}
          onChange={change}
          onHeard={hear}
          isSoundMissing={isSoundMissing}
          bar={(step) => bar(step, isDone ? onLeave : () => change({ isOpen: false }))}
          onLeave={onLeave}
        />
      ) : again === undefined ? (
        <Today
          talk={talk}
          isSoundMissing={isSoundMissing}
          bar={bar(undefined, onLeave)}
          onOpen={open}
        />
      ) : (
        <TalkAgain
          talk={talk}
          again={again}
          bar={bar(undefined, onLeave)}
          onOpen={() => open(true)}
          onToday={() => setAgain(undefined)}
        />
      )}
      <SoundSheet
        isOpen={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        switches={switches}
        canTalk={visit.canTalk}
        onCanTalkChange={(canTalk) => change({ canTalk })}
      />
    </>
  );
}

interface TodayProps {
  talk: Talk;
  isSoundMissing: boolean;
  bar: React.ReactNode;
  onOpen: (isNew: boolean) => void;
}

function Today({ talk, isSoundMissing, bar, onOpen }: TodayProps) {
  const { today, nextEvening } = talk;
  const story: StoryNow = { evening: nextEvening, isRunning: false };
  const isDone = today.state === "done";
  const scene = isDone ? wall : sceneAt(today.place, today.left?.to?.id, story, today);
  const picture = pictureOf(scene, isDone ? {} : today, story, "asleep");
  return (
    <TalkScreen ground={scene.ground}>
      <Place picture={picture} view={scene === wall ? todayView : scene.wide}>
        {bar}
      </Place>
      <TodayBody talk={talk} isSoundMissing={isSoundMissing} onOpen={onOpen} />
    </TalkScreen>
  );
}

interface TalkAgainProps extends Pick<TodayProps, "talk" | "bar"> {
  again: BigTalkNamed;
  onOpen: () => void;
  onToday: () => void;
}

function TalkAgain({ talk, again, bar, onOpen, onToday }: TalkAgainProps) {
  const scene = sceneAt(
    again.place,
    undefined,
    { evening: talk.nextEvening, isRunning: false },
    {},
  );
  return (
    <TalkScreen ground={scene.ground}>
      <Place picture={scene.pictureWith({})} view={scene.wide}>
        {bar}
      </Place>
      <AgainBody
        title={again.name}
        begin={talk.beginAgain(again.id)}
        onOpen={onOpen}
        onToday={onToday}
      />
    </TalkScreen>
  );
}

interface RunningTalkProps extends Omit<OpenPageProps, "talkAgain"> {
  moment: Moment;
  visit: VisitOnPage;
  onChange: (next: Partial<VisitOnPage>) => void;
  onHeard: (end: LineEnd) => void;
  isSoundMissing: boolean;
  bar: (step: Moment["step"]) => React.ReactNode;
}

function RunningTalk({
  talk,
  moment: stored,
  voice,
  isVoiceHeard,
  switches,
  visit,
  onChange,
  onHeard,
  isSoundMissing,
  bar,
  onLeave,
}: RunningTalkProps) {
  const moment = withWhatWasBefore(stored, visit.before);
  const { evening = talk.nextEvening, at, step } = moment;
  const story: StoryNow = { evening, isRunning: moment.evening !== undefined };
  const neverSpeaks = useDeviceSwitch(switches.neverSpeak);
  const hasMoreContrast = useMoreContrast();
  const [turn, setTurn] = useState<Turn>();
  const [shot, setShot] = useState<Shot>(() => shotOf(moment, story, undefined, false));
  const [firstCardAt, setFirstCardAt] = useState<number>();
  const [wholeTalk, setWholeTalk] = useState<string>();
  const [plays, setPlays] = useState({ at, taps: 0 });
  const table = useTable();
  const middle = useRef<HTMLDivElement>(null);
  const { onPointerDownCapture, isStray } = useOwnPress();

  if (
    isTurn(moment) &&
    (turn?.at !== at || turn.kind !== moment.kind || helpOf(turn) !== helpOf(moment))
  ) {
    setTurn(moment);
  }
  const shownTurn = isTurn(moment) ? moment : staysOnTurn(moment) ? turn : undefined;
  if (shot.at !== at) setShot(shotOf(moment, story, shot, staysOnTurn(moment)));
  if (firstCardAt === undefined && voicesOf(moment.told).length > 0) setFirstCardAt(at);

  const isSilentPhone = plays.at === at && plays.taps >= 3 && !visit.hasAskedForSound;
  const screen = `${at}-${isTurn(moment) ? helpOf(moment) : ""}-${wholeTalk ?? ""}-${isSilentPhone}`;
  const isHeardFirst = !voice.isOff && voicesOf(moment.told).length > 0 && !isSilentPhone;
  const isStillTheTurn = shownTurn !== undefined && shownTurn !== moment;
  const { focus, focusWords } = useScreenFocus(middle, screen, !isHeardFirst && !isStillTheTurn);

  const talkNow: TalkNow = {
    talk,
    voice,
    story,
    shot,
    actingOf(line) {
      const acts = shot.hasTable ? lineActs[line] : undefined;
      return acts && { acts, tell: table.tell };
    },
    speaking: neverSpeaks ? "never" : visit.canTalk ? "aloud" : "quietly",
    onCanTalk: (canTalk) => onChange({ canTalk }),
    firstCardAt,
    send: talk.send,
    focusWords,
    onHeard: (end) => {
      if (end !== undefined) onHeard(end);
      focus();
    },
  };

  function click(event: MouseEvent) {
    if (!isStray(event)) countPlays(event);
  }

  function countPlays({ target }: MouseEvent) {
    const play = target instanceof Element ? target.closest('[aria-label="Play"]') : null;
    if (play === null || play.getAttribute("aria-pressed") === "true") return;
    setPlays((now) => ({ at, taps: now.at === at ? now.taps + 1 : 1 }));
  }

  const { isNight } = shot;
  const { moves, tells, shows } = shot.direction;
  return (
    <div
      ref={middle}
      data-slot="running-talk"
      data-screen={screen}
      data-voice={isVoiceHeard ? "speaks" : "rests"}
      className="contents"
      onPointerDownCapture={onPointerDownCapture}
      onClickCapture={click}
    >
      <TalkScreen
        ground={shot.ground}
        isDark={isNight && !hasMoreContrast}
        {...(moves !== undefined && { moves })}
      >
        <Place
          picture={shot.picture}
          view={shot.view}
          tells={tells}
          isDark={isNight}
          inside={
            shot.hasTable && (
              <Suspense>
                <MangoTable pose={table.pose} />
              </Suspense>
            )
          }
        >
          {shows === "envelope" && <EnvelopeCard told={moment.told} />}
          {bar(step)}
        </Place>
        {moves === "goes-dark" && <p className="sr-only">It is dark now.</p>}
        <TalkNowProvider value={talkNow}>{body()}</TalkNowProvider>
      </TalkScreen>
    </div>
  );

  function body() {
    if (wholeTalk !== undefined) {
      const { name } = bigTalkInDays(wholeTalk);
      return (
        <WholeTalkBody talkId={wholeTalk} title={name} onBack={() => setWholeTalk(undefined)} />
      );
    }
    if (isSilentPhone) {
      return (
        <SilentPhoneBody
          at={at}
          told={shownTurn?.told ?? moment.told}
          onBack={(how) => {
            if (how === "reads") switches.writeVoices.set(true);
            onChange({ hasAskedForSound: true });
          }}
        />
      );
    }
    if (shownTurn !== undefined) {
      return (
        <TurnBody
          key={shownTurn.at}
          turn={shownTurn}
          after={moment.kind === "line" ? moment : undefined}
        />
      );
    }
    switch (moment.kind) {
      case "story":
        return <StoryBody key={at} moment={moment} onHearWhole={setWholeTalk} />;
      case "line":
        return <LineBody key={at} moment={moment} />;
      case "choice":
        return <ChoiceBody key={at} moment={moment} />;
      case "your-day":
        return <DayBody key={at} moment={moment} />;
      case "done":
        return (
          <DoneBody
            key={at}
            moment={moment}
            isSoundMissing={isSoundMissing}
            onHearWhole={setWholeTalk}
            onOneMore={() =>
              talk.begin(talk.minutes, "one more", () => {
                setFirstCardAt(undefined);
                onChange({ canTalk: true, hasAskedForSound: false, before: undefined });
              })
            }
            onLeave={onLeave}
          />
        );
      default:
        return null;
    }
  }
}

function useScreenFocus(
  place: React.RefObject<HTMLDivElement | null>,
  screen: string,
  isAtOnce: boolean,
): ScreenFocus {
  const done = useRef<string>(undefined);
  const focusWords = useCallback(() => {
    const middle = place.current?.querySelector('[data-slot="talk-middle"]');
    const isUsed = document.activeElement?.closest('button, input, [role="dialog"]') != null;
    if (isUsed || middle == null) return;
    const first =
      middle.querySelector('[data-slot="speaker-card"]') ?? middle.querySelector('[tabindex="-1"]');
    if (first instanceof HTMLElement) first.focus({ preventScroll: true });
  }, [place]);
  const focus = useCallback(() => {
    if (done.current === screen) return;
    done.current = screen;
    focusWords();
  }, [focusWords, screen]);
  useEffect(() => {
    if (isAtOnce) focus();
  }, [focus, isAtOnce]);
  return { focus, focusWords };
}

interface ScreenFocus {
  readonly focus: () => void;
  readonly focusWords: () => void;
}

function isTurn(moment: Moment): moment is Turn {
  return moment.kind === "grow" || moment.kind === "say-after" || moment.kind === "speak";
}

function helpOf(turn: Turn): string {
  return `${turn.kind === "speak" ? turn.helped : ""}${turn.isSecondTry ? "again" : ""}${turn.isSilent}`;
}

function staysOnTurn(moment: Moment): boolean {
  return moment.kind === "line" && !moment.asksForMissed && moment.pair === undefined;
}

function whatWasBefore({ moment, today: { left }, lines, voice }: Talk): VisitOnPage["before"] {
  if (moment === undefined || left?.line === undefined || left.to === undefined) return undefined;
  const said = left.means ?? lines.find(left.line, voice)?.meaning;
  if (said === undefined) return undefined;
  const verb = said.endsWith("?") ? "asked" : "told";
  return { at: moment.at, text: `You ${verb} ${inSentence(left.to.name)}: ${said}` };
}

function withWhatWasBefore(moment: Moment, before: VisitOnPage["before"]): Moment {
  if (before?.at !== moment.at || moment.kind === "line" || moment.kind === "done") return moment;
  return {
    ...moment,
    told: [{ is: "sentence", text: before.text, isNote: false }, ...moment.told],
  };
}

const todayView = { zoom: 1.12, x: 0.42, y: 0.44, height: 330 };
