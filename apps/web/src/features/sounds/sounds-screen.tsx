import type { SoundIntro, Voice } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { soundStarts as appSoundStarts, type SoundStart } from "../../audio/sound-start.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { nextAct } from "../steps/step-buttons.ts";
import { StepPlayer } from "../steps/step-player.tsx";
import { StepVoice } from "../steps/step-voice.tsx";
import { hiddenForStep } from "../steps/place-mark.tsx";
import { TrailBar } from "../steps/trail-bar.tsx";
import { useSwipe } from "../steps/use-swipe.ts";
import { hiddenForRoom } from "./room-mark.tsx";
import { layOutPhoneScreens } from "./intro-layout.ts";
import { LettersWay } from "./letters-way.tsx";
import { Copy, SoundWord } from "./sound-word.tsx";
import { labelOf, screenTrail, soundScreens, spokenScreen } from "./sound-screens.ts";
import { ToneKey } from "./tone-key.tsx";
import { usePhoneRoom } from "./use-phone-room.ts";
import { useScreenFocus } from "./use-screen-focus.ts";
import { useSounds } from "./use-sounds.ts";
import { useSoundsMotion } from "./use-sounds-motion.ts";
import { useWordInSight } from "./use-word-in-sight.ts";

export interface SoundsScreenProps {
  intro: SoundIntro;
  voice: Voice;
  audio: AudioPlayer;
  slower: SlowerStore;
  motion?: RideMotion | undefined;
  soundStarts?: SoundStart;
  firstScreen?: number;
  /** Whether the app knows which screen the address asks for. The page from the server does not. */
  isSettled?: boolean;
  /** Hears every screen that is shown. */
  onScreen?: (screen: number) => void;
  onClose: () => void;
  /** Hears Done on the last screen. */
  onDone: () => void;
}

/**
 * How to read the sounds, on a phone: four screens of a few words each. Play says the words one after
 * another. Next brings the next screen and says it. Before the sound was heard Next goes on in silence, as a
 * swipe does.
 */
export function SoundsScreen({
  intro,
  voice,
  audio,
  slower,
  motion = browserMotion,
  soundStarts = appSoundStarts,
  firstScreen = 0,
  isSettled = true,
  onScreen,
  onClose,
  onDone,
}: SoundsScreenProps) {
  const sounds = useSounds({
    intro,
    voice,
    audio,
    slower,
    motion,
    soundStarts,
    firstScreen,
    onDone,
  });
  const { run, frames, note, isSaying, isLast } = sounds;
  const { screen } = run;
  const hasFailed = sounds.status === "failed";
  const page = useRef<HTMLDivElement>(null);
  const heading = useScreenFocus(page, screen, isSettled);
  const home = useRef<HTMLButtonElement>(null);
  const hand = useSoundsMotion({ root: page, intro, voice, run, frames, onStill: sounds.settle });
  const room = usePhoneRoom(page);
  const isMeasured = useHydrated();
  const looks = useMemo(
    () =>
      layOutPhoneScreens(
        intro.map((words) => words.map((word) => word.lines[voice].syllables)),
        room,
      ),
    [intro, room, voice],
  );
  const swipe = useSwipe({
    hand,
    step: screen,
    steps: intro.length,
    reduced: () => motion.reduced(),
    onHold: sounds.hold,
    onStep: (next) => sounds.goTo(next, "swipe"),
  });

  useEffect(() => onScreen?.(screen), [onScreen, screen]);
  useWordInSight(page, run, motion);

  return (
    <div ref={page} data-may-end={sounds.mayEnd}>
      <ScreenFrame
        slot="sounds"
        headerClassName="justify-start gap-3 px-3"
        header={
          <>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className={iconButtonClassName}
            >
              <CloseIcon className="size-5.5" />
            </button>
            <TrailBar
              label="Screens"
              steps={screenTrail}
              step={screen}
              isHeard={run.heard.has(screen)}
              onStep={(next) => sounds.goTo(next, "back")}
              isSettled={isSettled}
              className="relative shrink-0 max-[219px]:hidden"
            />
            {note !== undefined && (
              <p className="mr-3 ml-auto text-right text-ui-sm text-muted-foreground max-[20.0625rem]:hidden">
                {note}
              </p>
            )}
          </>
        }
        footerClassName="bg-background pt-3.5 pb-[max(24px,env(safe-area-inset-bottom,0px))] sideways:pt-1 sideways:pb-[max(8px,env(safe-area-inset-bottom,0px))]"
        footer={
          <StepPlayer
            buttons={sounds.buttons}
            names={sounds.names}
            isEnd={isLast}
            ride={{ ballIsOut: isSaying && sounds.buttons.main === "stop", home }}
            onMain={sounds.pressMain}
            onNext={sounds.pressNext}
            onPressStart={sounds.pressStarts}
            slower={slowerThatPlays(slower, {
              audio,
              isSounding: sounds.buttons.main === "stop",
              play: sounds.pressMain,
            })}
          />
        }
      >
        <div
          data-settled={isSettled}
          className={cn(
            "relative flex flex-1 touch-pan-y flex-col overflow-x-clip px-6",
            hiddenForStep,
          )}
          {...swipe}
        >
          <div
            data-slot="sound-text"
            className="grid min-h-26 content-start pt-4 sideways:min-h-0 sideways:pt-1"
          >
            {soundScreens.map(({ title, text }, index) => {
              const isOpen = index === screen;
              const Title = isOpen ? "h1" : "p";
              return (
                <div
                  key={title}
                  data-heading={index}
                  aria-hidden={!isOpen}
                  className="col-start-1 row-start-1 flex flex-col gap-1.5 sideways:flex-row sideways:items-baseline sideways:gap-3"
                  style={{ visibility: isOpen ? undefined : "hidden" }}
                >
                  <Title
                    {...(isOpen && { ref: heading, tabIndex: -1 })}
                    className="text-ui-xl font-medium outline-none sideways:shrink-0"
                  >
                    {title}
                  </Title>
                  <div className="relative sideways:flex-1">
                    <p
                      data-slot="sound-sentence"
                      className={cn("text-ui-lead text-muted-foreground", hasFailed && "invisible")}
                    >
                      <Copy parts={text} />
                    </p>
                    {isOpen && (
                      <ClipError playback={sounds} className="absolute inset-x-0 top-0 text-left" />
                    )}
                  </div>
                </div>
              );
            })}
            {note !== undefined && (
              <p className="pt-1 text-ui-sm text-muted-foreground min-[20.0625rem]:hidden">
                {note}
              </p>
            )}
          </div>
          <div
            data-slot="sound-words"
            data-measured={isMeasured}
            className={cn("@container relative flex-1", hiddenForRoom)}
          >
            {intro.map((words, index) => {
              const look = looks[index];
              const isOpen = index === screen;
              return (
                <div
                  key={index}
                  data-screen={index}
                  aria-hidden={!isOpen}
                  inert={!isOpen}
                  className={cn(
                    "flex flex-wrap justify-start pb-3",
                    columns[index],
                    !isOpen && "absolute inset-x-0 top-0",
                  )}
                  style={{
                    paddingTop: look?.top,
                    rowGap: look?.rowGap,
                    columnGap: look?.columnGap,
                    visibility: isOpen ? undefined : "hidden",
                  }}
                >
                  {words.map((word, at) => {
                    const said = sounds.screens[index]?.[at];
                    const size = look?.sizes[at];
                    if (said === undefined || size === undefined) return null;
                    return (
                      <SoundWord
                        key={word.id}
                        word={word}
                        said={said}
                        label={labelOf(index, word.id)}
                        size={size}
                        motion={frames.after}
                        hasRing={at === 0 && !(isOpen && isSaying)}
                        onSay={() => sounds.sayOne(at)}
                        labelTop={look?.labelGaps[at] ?? 0}
                        className={cn(
                          index === 2 && at === 2 && "@max-[19rem]:col-span-2",
                          index === 3 &&
                            "w-auto min-[16rem]:col-span-2 min-[16rem]:grid min-[16rem]:grid-cols-subgrid min-[16rem]:items-center",
                        )}
                        helpClassName="text-[0.875rem] leading-4.5"
                        labelClassName={labelClassNames[index] ?? ""}
                        afterClassName={cn(
                          "text-[0.875rem]",
                          index === 3 ? "" : "ml-2.5 leading-none",
                        )}
                      />
                    );
                  })}
                  {index === 0 && (
                    <div
                      className="flex flex-col gap-5 max-[19rem]:order-first max-[19rem]:w-full max-[19rem]:pb-6 min-[19rem]:absolute min-[19rem]:right-0 sideways:flex-row-reverse"
                      style={{ top: look?.top }}
                    >
                      <ToneKey
                        className="gap-x-6 gap-y-2 max-[19rem]:grid max-[19rem]:grid-cols-2 min-[19rem]:flex-col sideways:gap-0"
                        itemClassName="items-center gap-3 text-[0.875rem]"
                      />
                      <LettersWay className="self-start" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <StepVoice
          text={`${spokenScreen(screen)} ${nextAct(sounds.buttons, sounds.names)}.`}
          step={screen}
          isSilent={sounds.isQuiet}
          hasFailed={false}
          isHeard={run.heard.has(screen)}
        />
      </ScreenFrame>
    </div>
  );
}

/** The labels of each screen. On the last one the tone goes to the next line after a long meaning. */
const labelClassNames: readonly string[] = [
  "text-[1.1875rem] leading-6.5",
  "text-[1.1875rem] leading-6.5",
  "leading-6",
  "flex-wrap gap-x-2 leading-5.5",
];

/**
 * The words of a screen stand in columns. `phoneRows` has the same rows. The last screen is a list, with what
 * it teaches beside each word.
 */
const columns: readonly string[] = [
  "flex-col sideways:flex-row",
  "flex-col sideways:flex-row",
  "grid grid-cols-[repeat(2,auto)] @min-[19rem]:grid-cols-[repeat(3,auto)] sideways:flex",
  "grid grid-cols-1 min-[16rem]:grid-cols-[auto_1fr] sideways:grid-cols-[auto_1fr_auto_1fr]",
];
