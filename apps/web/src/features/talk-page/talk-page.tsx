import type { Moment } from "@streetthai/talk";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { pictureBeside } from "@streetthai/talk/acts";
import { actsWithMango, answerWithMango, thingAfter, type ThingAct } from "../acts/acts.ts";
import type { BagsAtDoorProps, FourthBagIs } from "../acts/bags-at-door.tsx";
import { useBag } from "../acts/bag.ts";
import { actingOnTable, useTable } from "../acts/use-acting.ts";
import type { WalkingGeckoProps } from "../acts/walking-gecko.tsx";
import { Place } from "../daily-talk/place.tsx";
import { SoundSheet } from "../daily-talk/sound-sheet.tsx";
import { TalkBar } from "../daily-talk/talk-bar.tsx";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { TalkScreen } from "../daily-talk/talk-screen.tsx";
import { useTalkVoice, type TalkVoice } from "../daily-talk/talk-voice.ts";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";
import { AgainBody } from "./again-body.tsx";
import { geckoTurn, shotOf, type Shot } from "./camera.ts";
import { ChoiceBody } from "./choice-body.tsx";
import { DayBody } from "./day-body.tsx";
import { LineBody } from "./line-body.tsx";
import { EnvelopeCard } from "./night.tsx";
import {
  bigTalkInDays,
  bigTalkNamed,
  sceneAt,
  type BigTalkNamed,
  type StoryNow,
} from "./scenes.ts";
import { SilentPhoneBody } from "./silent-phone-body.tsx";
import { TalkNowProvider, type TalkNow } from "./talk-now.ts";
import { StoryBody } from "./story-body.tsx";
import { TurnBody, type Turn } from "./turn-body.tsx";
import { inSentence } from "../daily-talk/talk-text.ts";
import { inFewWords, voicesOf } from "./turn-words.ts";
import { useLowPhone, useMoreContrast } from "./use-media.ts";
import { useOwnPress } from "./use-own-press.ts";
import { useTalk, type Talk, type TalkSource } from "./use-talk.ts";
import { WholeTalkBody } from "./whole-talk-body.tsx";

export interface TalkPageProps extends TalkSource {
  readonly audio: AudioPlayer;
  readonly clock?: TalkClock;
  /** A whole talk that the Learner would like to have again. Without it, or with one that nobody knows, it is today's talk. */
  readonly talkAgain?: string | undefined;
  /** Back to where they came from: by the cross, and by itself once the talk is over. What was said counts already. */
  readonly onLeave: (how: LeftHow) => void;
}

export interface LeftHow {
  /** Three sounds in a row did not come. */
  readonly isSoundMissing: boolean;
  /** They would like today's talk instead of the whole one. */
  readonly toToday?: true;
}

/** The Daily Talk over the whole screen, from "Start" on *Today* until it is done. */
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
        Daily talk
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

const BagOnDesk = lazy(async () => ({
  default: (await import("../acts/bag-on-desk.tsx")).BagOnDesk,
}));

const loadGecko = async () => (await import("../acts/walking-gecko.tsx")).WalkingGecko;

const loadBagsAtDoor = async () => (await import("../acts/bags-at-door.tsx")).BagsAtDoor;

const loadPlaceThing = async () => ({
  default: (await import("../acts/place-thing.tsx")).PlaceThing,
});

const PlaceThing = lazy(loadPlaceThing);

/** What somebody's line has brought into the picture of this moment. */
interface ThingInPlace {
  readonly at: number;
  readonly act: ThingAct;
  readonly moves: boolean;
}

interface VisitOnPage {
  readonly isOpen: boolean;
  readonly canTalk: boolean;
  readonly hasAskedForSound: boolean;
  /** "You told Ploy: Not yet.", on the screen to which somebody came back. */
  readonly before?: { readonly at: number; readonly text: string } | undefined;
}

/** A talk begins and ends on *Today*. Whoever opens this page without one goes there. */
function OpenPage({ talk, voice, isVoiceHeard, switches, talkAgain, onLeave }: OpenPageProps) {
  const [again] = useState(() => bigTalkNamed(talkAgain));
  const [visit, setVisit] = useState<VisitOnPage>(() => ({
    isOpen: again === undefined,
    canTalk: true,
    hasAskedForSound: false,
    before: whatWasBefore(talk),
  }));
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [silentInRow, setSilentInRow] = useState(0);
  const change = (next: Partial<VisitOnPage>) => setVisit((now) => ({ ...now, ...next }));
  const hear = useCallback(({ hasFailed }: LineEnd) => {
    setSilentInRow((now) => (hasFailed ? now + 1 : 0));
  }, []);
  const isSoundMissing = silentInRow >= 3;
  const { moment } = talk;
  const isOver = visit.isOpen && (moment === undefined || moment.kind === "done");
  const leave = useEffectEvent(() => onLeave({ isSoundMissing }));
  useEffect(() => {
    if (isOver) leave();
  }, [isOver]);
  const bar = (progress: Moment["step"] | undefined) => (
    <TalkBar
      progress={progress && { step: progress.at, of: progress.of }}
      isSoundOff={voice.isOff}
      onEvent={({ type }) =>
        type === "leave" ? onLeave({ isSoundMissing }) : setIsSheetOpen(true)
      }
    />
  );
  return (
    <>
      {again !== undefined && !visit.isOpen ? (
        <TalkAgain
          talk={talk}
          again={again}
          bar={bar(undefined)}
          onOpen={() => change({ isOpen: true, before: undefined })}
          onToday={() => onLeave({ isSoundMissing, toToday: true })}
        />
      ) : (
        moment !== undefined && (
          <RunningTalk
            talk={talk}
            moment={moment}
            voice={voice}
            isVoiceHeard={isVoiceHeard}
            switches={switches}
            visit={visit}
            onChange={change}
            onHeard={hear}
            bar={bar}
          />
        )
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

interface TalkAgainProps {
  talk: Talk;
  bar: React.ReactNode;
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

interface RunningTalkProps extends Omit<OpenPageProps, "talkAgain" | "onLeave"> {
  moment: Moment;
  visit: VisitOnPage;
  onChange: (next: Partial<VisitOnPage>) => void;
  onHeard: (end: LineEnd) => void;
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
  bar,
}: RunningTalkProps) {
  const moment = withWhatWasBefore(stored, visit.before);
  const { evening = talk.nextEvening, at, step } = moment;
  const story: StoryNow = { evening, isRunning: moment.evening !== undefined };
  const neverSpeaks = useDeviceSwitch(switches.neverSpeak);
  const hasMoreContrast = useMoreContrast();
  const isLow = useLowPhone();
  const [turn, setTurn] = useState<Turn>();
  const [shot, setShot] = useState<Shot>(() => shotOf(moment, story, undefined, false));
  const [firstCardAt, setFirstCardAt] = useState<number>();
  const [wholeTalk, setWholeTalk] = useState<string>();
  const [plays, setPlays] = useState({ at, taps: 0 });
  const table = useTable();
  const bag = useBag();
  const [moved] = useState(() => new Set<string>());
  const [thing, setThing] = useState<ThingInPlace>();
  const [fourth, setFourth] = useState<FourthBagIs>("away");
  const [BagsAtDoor, setBagsAtDoor] = useState<ComponentType<BagsAtDoorProps>>();
  const [hushedAt, setHushedAt] = useState<number>();
  const [WalkingGecko, setWalkingGecko] = useState<ComponentType<WalkingGeckoProps>>();
  useEffect(() => {
    loadPlaceThing().catch(() => undefined);
    loadGecko().then(
      (loaded) => setWalkingGecko(() => loaded),
      () => undefined,
    );
    loadBagsAtDoor().then(
      (loaded) => setBagsAtDoor(() => loaded),
      () => undefined,
    );
  }, []);
  const middle = useRef<HTMLDivElement>(null);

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
  const { onPointerDownCapture, isStray } = useOwnPress(
    isStillTheTurn ? undefined : screen,
    voice.clock,
  );
  const { focus, focusWords } = useScreenFocus(middle, screen, !isHeardFirst && !isStillTheTurn);

  const turnOfGecko = hushedAt === at ? "waits" : geckoTurn(moment, shot);
  const talkNow: TalkNow = {
    talk,
    voice,
    isVoiceHeard,
    story,
    shot,
    isGeckoComing: shot.isWallNew && turnOfGecko === "heard" && !voice.clock.reduced(),
    onHush: () => setHushedAt(at),
    actingOf(id, line) {
      if (shot.bag === "yours") return bag.actingOf(id, line);
      const acts = shot.hasTable ? actsWithMango(id, line) : undefined;
      return acts && actingOnTable(acts, table);
    },
    picturedIn(id, line) {
      const isActed = shot.hasTable && actsWithMango(id, line) !== undefined;
      return isActed ? undefined : pictureBeside(id, line);
    },
    answeringTo(id) {
      if (shot.bag === "hers") return bag.eating;
      if (shot.door === "fourth-comes") {
        return { act: () => setFourth("comes"), rest: () => setFourth(hung) };
      }
      if (shot.hasTable) {
        const act = answerWithMango(id);
        return {
          act: () => table.tell(act ? { type: "answer", act } : { type: "arrive" }),
          rest: () => table.tell({ type: "rest" }),
        };
      }
      const act = thingAfter(id);
      if (act === undefined || (act === "bag-comes" && hasBag(shot))) return undefined;
      return {
        act: () => setThing({ at, act, moves: true }),
        rest: () => setThing((now) => now && { ...now, moves: false }),
      };
    },
    speaking: neverSpeaks ? "never" : visit.canTalk ? "aloud" : "quietly",
    onCanTalk: (canTalk) => onChange({ canTalk }),
    firstCardAt,
    moved,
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
    if (play === null || play.closest('[data-slot="lines-to-choose"]') !== null) return;
    if (play.getAttribute("aria-pressed") === "true") return;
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
        isNight={isNight && !hasMoreContrast}
        {...(moves !== undefined && { moves })}
      >
        <Place
          picture={BagsAtDoor === undefined ? shot.picture : shot.behindBags}
          view={shot.view}
          tells={tells}
          isNight={isNight}
          isMovable={shot.picture.gecko !== undefined}
          inside={
            <>
              {WalkingGecko !== undefined && shot.picture.gecko !== undefined && (
                <WalkingGecko
                  at={at}
                  turn={turnOfGecko}
                  clock={voice.clock}
                  isVoiceHeard={isVoiceHeard}
                />
              )}
              {BagsAtDoor !== undefined && shot.door !== undefined && (
                <BagsAtDoor
                  fall={shot.door === "bags-fall"}
                  fourth={shot.door === "four" ? "hangs" : fourth}
                  clock={voice.clock}
                />
              )}
              {shot.hasTable && (
                <Suspense>
                  <MangoTable pose={table.pose} motion={voice.clock} />
                </Suspense>
              )}
              {shot.bag !== undefined && (
                <Suspense>
                  <BagOnDesk pose={bag.pose} opensAt={shot.bag} />
                </Suspense>
              )}
            </>
          }
        >
          {thing?.at === at && (
            <Suspense>
              <PlaceThing act={thing.act} moves={thing.moves} isOnRight={shot.pointsTo < 0.5} />
            </Suspense>
          )}
          {shows === "envelope" && <EnvelopeCard told={moment.told} />}
          {bar(step)}
        </Place>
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
          turn={isLow ? inFewWords(shownTurn) : shownTurn}
          after={moment.kind === "line" ? moment : undefined}
        />
      );
    }
    const screenNow = isLow ? inFewWords(moment) : moment;
    switch (screenNow.kind) {
      case "story":
        return <StoryBody key={at} moment={screenNow} onHearWhole={setWholeTalk} />;
      case "line":
        return <LineBody key={at} moment={screenNow} />;
      case "choice":
        return <ChoiceBody key={at} moment={screenNow} />;
      case "your-day":
        return <DayBody key={at} moment={screenNow} />;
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

/** What comes through the door is on the peg at once when it has to end. */
function hung(now: FourthBagIs): FourthBagIs {
  return now === "comes" ? "hangs" : now;
}

/** The bag that the line is about stands there already. */
function hasBag({ picture }: Shot): boolean {
  return picture.things?.some((thing) => thing === "bag") === true;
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
