import type { Voice } from "@streetthai/content";
import { Link, ScriptOnce, useHydrated } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "../../components/logo-mark.tsx";
import { NavGlyph } from "../../components/nav-items.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { openerIn, type FocusReturn } from "../../lib/focus-return.ts";
import { carryChange, fadeChange } from "../../lib/screen-change.ts";
import { cn } from "../../lib/utils.ts";
import type { SceneSeen, StageMemory } from "../../stage/stage-memory.ts";
import type { NextPhrase } from "../topics/next-phrase.ts";
import { placesKey } from "../topics/places.ts";
import { ScenePath } from "./scene-path.tsx";
import { useNextOnHome, type HomeSource } from "./use-next-on-home.ts";

export interface HomeScreenProps extends HomeSource {
  voice: Voice;
  memory: StageMemory;
  focusReturn: FocusReturn;
}

/**
 * The Home tab on a phone: the Scene the Learner is in, as a path of strokes with the ball at the next
 * phrase, one button that opens this phrase, and round shortcuts to Food and Prices. No Review,
 * hands-free, days left or time of day (ch.07 §1B).
 */
export function HomeScreen({ voice, memory, focusReturn, ...source }: HomeScreenProps) {
  const { next } = useNextOnHome(source);
  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col sideways:max-w-180 bg-background pt-[env(safe-area-inset-top,0px)] pr-[max(24px,env(safe-area-inset-right,0px))] pb-(--tab-clear) pl-[max(24px,env(safe-area-inset-left,0px))] text-foreground">
      <HidesChangingScene />
      <header className="flex min-h-13 shrink-0 items-center">
        <h1>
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
        />
      )}
      <nav aria-label="Practise" className="flex shrink-0 flex-wrap justify-around gap-y-4 py-6">
        {shortcuts.map(({ label, to, icon }) => (
          <Link
            key={to}
            to={to}
            viewTransition={fadeChange}
            className="group/shortcut flex min-w-19 flex-col items-center gap-2 text-ui-xs text-muted-foreground touch-control"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-card text-card-foreground transition-[scale] duration-120 ease-settle group-active/shortcut:scale-96 motion-reduce:group-active/shortcut:scale-100">
              <NavGlyph strokeWidth={2} className="size-5.5">
                {icon}
              </NavGlyph>
            </span>
            {label}
          </Link>
        ))}
      </nav>
    </main>
  );
}

/**
 * The page's HTML shows the first Scene, because only the browser knows the Learner's place. This marks
 * the page before it is painted, so that a Learner who has a place never sees that Scene first.
 */
export function HidesChangingScene() {
  return (
    <ScriptOnce>{`try{if(localStorage.getItem(${JSON.stringify(placesKey)}))document.documentElement.dataset.place=""}catch(e){}`}</ScriptOnce>
  );
}

/** The classes of what `HidesChangingScene` hides, on an element with `data-settled`. */
export const hiddenUntilSettled = "in-data-[place]:data-[settled=false]:invisible";

interface SceneOnHomeProps {
  next: NextPhrase;
  voice: Voice;
  memory: StageMemory;
  focusReturn: FocusReturn;
}

function SceneOnHome({ next, voice, memory, focusReturn }: SceneOnHomeProps) {
  const { topic, scene, phrase, index } = next;
  const [seen] = useState<SceneSeen | undefined>(memory.home);
  const name = sceneName(next);
  useEffect(() => {
    memory.home = { scene: name, index };
  }, [index, memory, name]);
  const meaning = asTitle(phrase.meaning);

  return (
    <section
      aria-labelledby="home-scene"
      data-slot="home-scene"
      data-settled={useHydrated()}
      className={cn(
        "flex flex-1 flex-col",
        hiddenUntilSettled,
        seen !== undefined && seen.scene !== name && "motion-safe:animate-home-scene",
      )}
    >
      <p className="shrink-0 pt-2 text-ui-lead text-muted-foreground tall:pt-4">{topic.title}</p>
      <h2 id="home-scene" className="mt-0.5 shrink-0 text-ui-scene text-balance wrap-anywhere">
        {scene.title}
      </h2>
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
      <Link
        to="/phrases/$id"
        params={{ id: phrase.id }}
        viewTransition={carryChange}
        ref={(element) => focusReturn.returnFocus(start, element)}
        onClick={() => focusReturn.opened(start)}
        aria-label={`Start: ${meaning}`}
        className="screen-act flex min-h-16 shrink-0 items-center sideways:min-h-12 justify-center rounded-full bg-primary px-5 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100"
      >
        Start
      </Link>
    </section>
  );
}

const start = openerIn("home", "start");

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
