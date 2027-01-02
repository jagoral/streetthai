import type { Moment } from "@streetthai/talk";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type MouseEvent } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { Place } from "../daily-talk/place.tsx";
import { SoundSheet } from "../daily-talk/sound-sheet.tsx";
import { TalkBar } from "../daily-talk/talk-bar.tsx";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { TalkScreen } from "../daily-talk/talk-screen.tsx";
import { useTalkVoice, type TalkVoice } from "../daily-talk/talk-voice.ts";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";
import { shotOf, type Shot } from "./camera.ts";
import { ChoiceBody } from "./choice-body.tsx";
import { DayBody } from "./day-body.tsx";
import { LineBody } from "./line-body.tsx";
import { EnvelopeCard } from "./night.tsx";
import { bigTalkInDays, type StoryNow } from "./scenes.ts";
import { SilentPhoneBody } from "./silent-phone-body.tsx";
import { StageProvider, type Stage } from "./stage.ts";
import { StoryBody } from "./story-body.tsx";
import { TurnBody, type Turn } from "./turn-body.tsx";
import { inSentence, voicesOf } from "./turn-words.ts";
import { useMoreContrast } from "./use-more-contrast.ts";
import { useOwnPress } from "./use-own-press.ts";
import { useTalk, type Talk, type TalkSource } from "./use-talk.ts";
import { WholeTalkBody } from "./whole-talk-body.tsx";

export interface TalkPageProps extends TalkSource {
  readonly audio: AudioPlayer;
  readonly clock?: TalkClock;
  /** Back to *Today*: by the cross, and by itself once the talk is over. What was said counts already. */
  readonly onLeave: (how: LeftHow) => void;
}

export interface LeftHow {
  /** Three sounds in a row did not come. */
  readonly isSoundMissing: boolean;
}

/** The Daily Talk over the whole screen, from "Start" on *Today* until it is done. */
export function TalkPage({ onLeave, clock, ...source }: TalkPageProps) {
  const talk = useTalk(source);
  const voice = useTalkVoice(source.audio, source.dailyTalk.switches, clock);
  return talk === undefined ? (
    <TalkScreen ground="stairs">
      <h1 aria-busy="true" className="sr-only">
        Daily talk
      </h1>
    </TalkScreen>
  ) : (
    <OpenPage talk={talk} voice={voice} switches={source.dailyTalk.switches} onLeave={onLeave} />
  );
}

interface OpenPageProps extends Pick<TalkPageProps, "onLeave"> {
  talk: Talk;
  voice: TalkVoice;
  switches: TalkSource["dailyTalk"]["switches"];
}

interface VisitOnPage {
  readonly canTalk: boolean;
  readonly hasAskedForSound: boolean;
  /** "You told Ploy: Not yet.", on the screen to which somebody came back. */
  readonly before?: { readonly at: number; readonly text: string } | undefined;
}

/** A talk begins and ends on *Today*. Whoever opens this page without one goes there. */
function OpenPage({ talk, voice, switches, onLeave }: OpenPageProps) {
  const [visit, setVisit] = useState<VisitOnPage>(() => ({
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
  const isOver = moment === undefined || moment.kind === "done";
  const leave = useEffectEvent(() => onLeave({ isSoundMissing }));
  useEffect(() => {
    if (isOver) leave();
  }, [isOver]);
  return (
    <>
      {moment !== undefined && (
        <RunningTalk
          talk={talk}
          moment={moment}
          voice={voice}
          switches={switches}
          visit={visit}
          onChange={change}
          onHeard={hear}
          bar={({ at, of }) => (
            <TalkBar
              progress={{ step: at, of }}
              isSoundOff={voice.isOff}
              onEvent={({ type }) =>
                type === "leave" ? onLeave({ isSoundMissing }) : setIsSheetOpen(true)
              }
            />
          )}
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

interface RunningTalkProps extends Omit<OpenPageProps, "onLeave"> {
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
  const [turn, setTurn] = useState<Turn>();
  const [shot, setShot] = useState<Shot>(() => shotOf(moment, story, undefined, false));
  const [firstCardAt, setFirstCardAt] = useState<number>();
  const [wholeTalk, setWholeTalk] = useState<string>();
  const [plays, setPlays] = useState({ at, taps: 0 });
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

  const stage: Stage = {
    talk,
    voice,
    story,
    shot,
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
      className="contents"
      onPointerDownCapture={onPointerDownCapture}
      onClickCapture={click}
    >
      <TalkScreen
        ground={shot.ground}
        isDark={isNight && !hasMoreContrast}
        {...(moves !== undefined && { moves })}
      >
        <Place picture={shot.picture} view={shot.view} tells={tells} isDark={isNight}>
          {shows === "envelope" && <EnvelopeCard told={moment.told} />}
          {bar(step)}
        </Place>
        {moves === "goes-dark" && <p className="sr-only">It is dark now.</p>}
        <StageProvider value={stage}>{body()}</StageProvider>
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
