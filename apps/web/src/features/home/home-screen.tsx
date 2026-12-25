import type { Voice } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { DeviceMarks, hiddenForPlace } from "../../components/device-marks.tsx";
import { LogoMark } from "../../components/logo-mark.tsx";
import { NavGlyph } from "../../components/nav-items.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { openerIn, type FocusReturn, useOpener } from "../../lib/focus-return.ts";
import { carryChange } from "../../lib/screen-change.ts";
import { cn } from "../../lib/utils.ts";
import type { SceneSeen, StageMemory } from "../../stage/stage-memory.ts";
import type { SoundsMark } from "../sounds/sounds-mark.ts";
import { SoundsRow } from "../sounds/sounds-row.tsx";
import type { NextPhrase } from "../topics/next-phrase.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { wordsTitle } from "../words/set-words.ts";
import { WordsIcon } from "../words/words-icon.tsx";
import { ScenePath } from "./scene-path.tsx";
import { useNextOnHome, type HomeSource } from "./use-next-on-home.ts";

export interface HomeScreenProps extends HomeSource {
  voice: Voice;
  memory: StageMemory;
  focusReturn: FocusReturn;
  soundsMark: SoundsMark;
}

/**
 * The Home tab on a phone: the Scene the Learner is in, as a path of strokes with the ball at the next
 * phrase, one button that opens this phrase, and round shortcuts to Food, Prices and the Word Sets. No Review,
 * hands-free, days left or time of day (ch.07 §1B).
 */
export function HomeScreen({ voice, memory, focusReturn, soundsMark, ...source }: HomeScreenProps) {
  const { next } = useNextOnHome(source);
  const words = useOpener(focusReturn, openerIn("home", "words"));
  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col sideways:max-w-180 bg-background pt-[env(safe-area-inset-top,0px)] pr-[max(24px,env(safe-area-inset-right,0px))] pb-(--tab-clear) pl-[max(24px,env(safe-area-inset-left,0px))] text-foreground">
      <DeviceMarks />
      <header className="flex min-h-13 shrink-0 items-center">
        <h1 tabIndex={-1} className="outline-none">
          <LogoMark className="h-7 w-auto" />
          <span className="sr-only">StreetThai</span>
        </h1>
      </header>
      {next !== undefined && (
        <SceneOnHome
          key={sceneName(next)}
          next={next}
          voice={voice}
          memory={memory}
          focusReturn={focusReturn}
          soundsMark={soundsMark}
          isWaiting={source.isWaiting}
        />
      )}
      <nav aria-label="Practise" className="flex shrink-0 flex-wrap justify-around gap-y-4 py-6">
        {shortcuts.map(({ label, to, icon }) => (
          <Link key={to} to={to} className={shortcutClassName}>
            <ShortcutFace label={label}>
              <NavGlyph strokeWidth={2} className="size-5.5">
                {icon}
              </NavGlyph>
            </ShortcutFace>
          </Link>
        ))}
        {source.content.wordSets.length > 0 && (
          <Link
            to="/phrases/words"
            search={{ from: "home" }}
            {...words}
            className={shortcutClassName}
          >
            <ShortcutFace label={wordsTitle}>
              <WordsIcon className="size-5.5" />
            </ShortcutFace>
          </Link>
        )}
      </nav>
    </main>
  );
}

const shortcutClassName =
  "group/shortcut flex min-w-19 flex-col items-center gap-2 text-ui-xs text-muted-foreground touch-control";

interface ShortcutFaceProps {
  label: string;
  /** The icon in the circle. */
  children: ReactNode;
}

function ShortcutFace({ label, children }: ShortcutFaceProps) {
  return (
    <>
      <span className="flex size-14 items-center justify-center rounded-full bg-card text-card-foreground transition-[scale] duration-120 ease-settle group-active/shortcut:scale-96 motion-reduce:group-active/shortcut:scale-100">
        {children}
      </span>
      {label}
    </>
  );
}

interface SceneOnHomeProps extends Pick<HomeSource, "isWaiting"> {
  next: NextPhrase;
  voice: Voice;
  memory: StageMemory;
  focusReturn: FocusReturn;
  soundsMark: SoundsMark;
}

function SceneOnHome({
  next,
  voice,
  memory,
  focusReturn,
  soundsMark,
  isWaiting,
}: SceneOnHomeProps) {
  const { topic, scene, phrase, index } = next;
  const [seen] = useState<SceneSeen | undefined>(memory.home);
  const name = sceneName(next);
  useEffect(() => {
    memory.home = { scene: name, index };
  }, [index, memory, name]);
  const meaning = asTitle(phrase.meaning);
  const opener = useOpener(focusReturn, openerIn("home", "start"));
  const start = useRef<HTMLAnchorElement>(null);
  const { ref: openerRef } = opener;
  const startRef = useCallback(
    (element: HTMLAnchorElement | null) => {
      start.current = element;
      openerRef(element);
    },
    [openerRef],
  );
  const [isRowHidden, setRowHidden] = useState(false);
  useEffect(() => focusReturn.returnElsewhere("home", start.current), [focusReturn]);

  return (
    <section
      aria-labelledby="home-scene"
      data-slot="home-scene"
      data-settled={useHydrated() && !isWaiting}
      className={cn(
        "flex flex-1 flex-col",
        hiddenForPlace,
        seen !== undefined && seen.scene !== name && "motion-safe:animate-home-scene",
      )}
    >
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 pt-2 tall:pt-4">
        <TopicPicture
          topic={topic.id}
          drawing="large"
          className="size-[80px] rounded-[20px] sideways:size-[56px] sideways:rounded-[16px] tall:size-[112px] tall:rounded-[28px]"
        />
        <div className="min-w-[min(100%,10rem)] flex-1">
          <p className="text-ui-lead text-muted-foreground">{topic.title}</p>
          <h2 id="home-scene" className="mt-0.5 text-ui-scene text-balance wrap-anywhere">
            {scene.title}
          </h2>
        </div>
      </div>
      <p className="shrink-0 pt-3 text-ui-sm sideways:pt-1 tall:pt-5">
        <span aria-hidden="true">
          <span className="text-muted-foreground">Next</span> {meaning}
        </span>
        <span className="sr-only">
          {`Next: ${phrase.meaning} ${index + 1} of ${scene.phrases.length}.`}
        </span>
      </p>
      <ScenePath
        scene={scene}
        voice={voice}
        next={index}
        rides={seen !== undefined && seen.scene === name && seen.index < index}
      />
      <SoundsRow mark={soundsMark} start={start} onHide={() => setRowHidden(true)} />
      <p role="status" className="sr-only">
        {isRowHidden && "You can find it in Help."}
      </p>
      <Link
        to="/phrases/$id"
        params={{ id: phrase.id }}
        viewTransition={carryChange}
        ref={startRef}
        onClick={opener.onClick}
        aria-label={`Start: ${meaning}`}
        className="screen-act flex min-h-16 shrink-0 items-center sideways:min-h-12 justify-center rounded-full bg-primary px-5 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100"
      >
        Start
      </Link>
    </section>
  );
}

function sceneName({ topic, scene }: NextPhrase): string {
  return `${topic.id}/${scene.id}`;
}

interface Shortcut {
  readonly label: string;
  readonly to: string;
  readonly icon: ReactNode;
}

const shortcuts = [
  {
    label: "Order food",
    to: "/food",
    icon: (
      <>
        <path d="M3 11h18a9 9 0 0 1-18 0z" />
        <path d="M9 3v4M13 2v5M17 4l-3 4" />
      </>
    ),
  },
  {
    label: "Prices",
    to: "/prices",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path strokeWidth={1.8} d="M12 5.5v13M9.5 8h3.5a2 2 0 0 1 0 4H9.5h4a2 2 0 0 1 0 4H9.5z" />
      </>
    ),
  },
] as const satisfies readonly Shortcut[];
