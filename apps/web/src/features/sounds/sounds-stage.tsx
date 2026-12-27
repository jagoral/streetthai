import { useHydrated } from "@tanstack/react-router";
import { Fragment, useEffect, useMemo, useRef } from "react";
import { soundStarts as appSoundStarts } from "../../audio/sound-start.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { cn } from "../../lib/utils.ts";
import { browserMotion } from "../../ride/ride-motion.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { nextAct } from "../steps/step-buttons.ts";
import { StepStagePlayer } from "../steps/step-stage-player.tsx";
import { StepVoice } from "../steps/step-voice.tsx";
import { hiddenForStep } from "../steps/place-mark.tsx";
import { TrailBar } from "../steps/trail-bar.tsx";
import { StageClipError } from "../phrases/phrase-stage.tsx";
import { layOutDesktopScreens, widestRow } from "./intro-layout.ts";
import { hiddenForRoom } from "./room-mark.tsx";
import { LettersWay } from "./letters-way.tsx";
import { Copy, SoundWord } from "./sound-word.tsx";
import { labelOf, screenTrail, soundScreens, spokenScreen } from "./sound-screens.ts";
import { ToneKey } from "./tone-key.tsx";
import type { SoundsScreenProps } from "./sounds-screen.tsx";
import { useSoundsMotion } from "./use-sounds-motion.ts";
import { useScreenFocus } from "./use-screen-focus.ts";
import { useSounds } from "./use-sounds.ts";

/**
 * How to read the sounds, on a desktop: it fills the window, and the words of a screen stand on one line.
 * Space plays, Enter goes on, a number says its word, Left and Right look at the other screens, Esc closes.
 */
export function SoundsStage({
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
  const window = useStageWindow();
  const isMeasured = useHydrated();
  const page = useRef<HTMLElement>(null);
  const heading = useScreenFocus(page, screen, isSettled, true);
  const home = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  useSoundsMotion({ root: page, intro, voice, run, frames, onStill: sounds.settle });
  const looks = useMemo(
    () =>
      layOutDesktopScreens(
        intro.map((words) => words.map((word) => word.lines[voice].syllables)),
        {
          width: (window.width - 2 * sideSpace) * window.scale,
          height: (window.height - besidesWords) * window.scale,
          isLow: window.height < 700,
          scale: window.scale,
        },
      ),
    [intro, voice, window],
  );
  const isNarrow = window.width - 2 * sideSpace < widestRow;

  useEffect(() => onScreen?.(screen), [onScreen, screen]);

  const numbers = (intro[screen] ?? []).map((_word, at) => [`${at + 1}`, () => sounds.sayOne(at)]);
  useStageKeys({
    " ": sounds.toggle,
    Enter: sounds.goOn,
    ArrowLeft: () => sounds.goTo(screen - 1, "at-once"),
    ArrowRight: () => sounds.goTo(screen + 1, "at-once"),
    Escape: onClose,
    ...Object.fromEntries(numbers),
  });

  return (
    <main
      ref={page}
      data-slot="sounds"
      data-may-end={sounds.mayEnd}
      className="flex h-dvh flex-col overflow-y-auto bg-background px-12 text-foreground"
    >
      <div className="mx-auto flex w-full max-w-260 flex-1 flex-col pb-9">
        <header className="flex h-21 shrink-0 items-center">
          <button
            type="button"
            aria-label="Close"
            aria-keyshortcuts="Escape"
            onClick={onClose}
            className="-ml-3.5 flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-120 ease-settle hover:bg-muted"
          >
            <CloseIcon className="size-5.5" />
          </button>
          <span className="mr-6.5 ml-3 flex">
            <KeyHint>Esc</KeyHint>
          </span>
          <TrailBar
            label="Screens"
            steps={screenTrail}
            step={screen}
            isHeard={run.heard.has(screen)}
            onStep={(next) => sounds.goTo(next, "back")}
            isSettled={isSettled}
            className="relative shrink-0"
          />
          {note !== undefined && <p className="ml-6.5 text-ui-sm text-muted-foreground">{note}</p>}
        </header>
        <div
          data-settled={isSettled}
          className={cn("relative flex flex-1 flex-col", hiddenForStep)}
        >
          <div className="grid shrink-0 pt-3">
            {soundScreens.map(({ title, text }, index) => {
              const isOpen = index === screen;
              const Title = isOpen ? "h1" : "p";
              return (
                <div
                  key={title}
                  data-heading={index}
                  aria-hidden={!isOpen}
                  className="col-start-1 row-start-1"
                  style={{ visibility: isOpen ? undefined : "hidden" }}
                >
                  <Title
                    {...(isOpen && { ref: heading, tabIndex: -1 })}
                    className="text-[2.75rem] leading-12.5 font-normal tracking-[-0.02em] outline-none"
                  >
                    {title}
                  </Title>
                  <p className="pt-2 text-[1.25rem] leading-7 text-muted-foreground">
                    <Copy parts={text} />
                  </p>
                  {index === 0 && (
                    <div className="absolute top-3 right-0 flex flex-col items-end gap-4">
                      <ToneKey
                        className="gap-5"
                        itemClassName="min-w-12 flex-col items-center gap-2 text-[1rem]"
                      />
                      <LettersWay className="z-10 rounded-xl hover:bg-muted" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div
            data-measured={isMeasured}
            className={cn("grid flex-1 items-center py-6", hiddenForRoom)}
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
                  className={cn("col-start-1 row-start-1", columns[index])}
                  style={{ visibility: isOpen ? undefined : "hidden" }}
                >
                  {words.map((word, at) => {
                    const said = sounds.screens[index]?.[at];
                    const size = look?.sizes[at];
                    if (said === undefined || size === undefined) return null;
                    return (
                      <Fragment key={word.id}>
                        {index === 2 && at > 0 && (
                          <span className="grow" style={{ flexGrow: at === 3 ? pairGap : 1 }} />
                        )}
                        <SoundWord
                          word={word}
                          said={said}
                          label={labelOf(index, word.id)}
                          size={size}
                          motion={frames.after}
                          hasRing={at === 0 && !(isOpen && isSaying)}
                          onSay={() => sounds.sayOne(at)}
                          labelTop={(look?.labelGap ?? 0) * window.scale}
                          labelClassName={cn(
                            index < 2
                              ? "text-[1.375rem] leading-7"
                              : isNarrow
                                ? "text-ui-lead leading-6.5"
                                : "text-[1.1875rem] leading-6.5",
                          )}
                          helpClassName="mt-2 max-w-60 text-[1rem] leading-6"
                          afterClassName="ml-3 text-[1rem] leading-none"
                          hint={
                            <span className={cn("flex self-center", index < 2 ? "ml-3" : "ml-2.5")}>
                              <KeyHint>{`${at + 1}`}</KeyHint>
                            </span>
                          }
                          shortcut={`${at + 1}`}
                        />
                      </Fragment>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
        <div className="sticky bottom-0 z-30 flex h-21 shrink-0 items-center gap-8 bg-background">
          <StepStagePlayer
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
            main={main}
          />
          <StageClipError playback={sounds} />
        </div>
      </div>
      <StepVoice
        text={`${spokenScreen(screen)} ${nextAct(sounds.buttons, sounds.names)}.`}
        step={screen}
        isSilent={sounds.isQuiet}
        hasFailed={false}
        isHeard={run.heard.has(screen)}
      />
    </main>
  );
}

/** The least space beside the row of words, in frame px. */
const sideSpace = 48;
/** How much of the window the bar, the text, the player and the space around them take, in frame px. */
const besidesWords = 350;
/** How much wider the space between the two groups of similar consonants is than the others. */
const pairGap = 2.45;
/** The words of a screen stand on one line. On the last one each has a column, for the help under it. */
const columns: readonly string[] = [
  "grid grid-cols-2 gap-x-15",
  "grid grid-cols-2 gap-x-15",
  "flex justify-between",
  "grid grid-cols-[repeat(3,1fr)_auto] gap-x-8",
];
