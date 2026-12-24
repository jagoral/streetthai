import type { PhraseCard, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useState, type MouseEvent, type ReactNode } from "react";
import { LogoMark } from "../../components/logo-mark.tsx";
import { NavGlyph } from "../../components/nav-items.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { playOnTop } from "../../lib/play-on-top.ts";
import { carryChange, fadeChange } from "../../lib/screen-change.ts";
import { cn } from "../../lib/utils.ts";
import { PhrasePath } from "./phrase-path.tsx";

export interface HomeScreenProps {
  /** The free phrases, the one to start with first. */
  phrases: readonly PhraseCard[];
  voice: Voice;
}

/**
 * The Home tab on a phone: how many free phrases there are, the path of their strokes with the ball
 * at the first one, which is named above it, one pill that opens it, and round shortcuts to Food and
 * Prices. No Review, hands-free, days left or time of day (ch.07 §1B).
 */
export function HomeScreen({ phrases, voice }: HomeScreenProps) {
  const [picked, setPicked] = useState(0);
  const next = phrases[picked];

  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col bg-background pt-[env(safe-area-inset-top,0px)] pr-[max(24px,env(safe-area-inset-right,0px))] pb-(--tab-clear) pl-[max(24px,env(safe-area-inset-left,0px))] text-foreground">
      <header className="flex min-h-13 shrink-0 items-center">
        <h1>
          <LogoMark className="h-7 w-auto" />
          <span className="sr-only">StreetThai</span>
        </h1>
      </header>
      {next !== undefined && (
        <>
          <p className="flex shrink-0 flex-wrap items-baseline gap-x-3 pt-2">
            <span className="text-ui-number">{phrases.length}</span>{" "}
            <span className="text-ui-md text-muted-foreground">free phrases to learn</span>
          </p>
          <p className="shrink-0 pt-4 pb-5 text-ui-sm tall:pt-6 tall:pb-7">
            <span className="text-muted-foreground">Next</span> {asTitle(next.meaning)}
          </p>
          <PhrasePath phrases={phrases} voice={voice} picked={picked} onPick={setPicked} />
          <Link
            to="/phrases/$id"
            params={{ id: next.id }}
            viewTransition={carryChange}
            aria-label={`Start: ${asTitle(next.meaning)}`}
            className="screen-act mt-6 flex min-h-16 tall:mt-auto shrink-0 items-center justify-center rounded-full bg-primary px-5 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100"
          >
            Start
          </Link>
        </>
      )}
      <nav aria-label="Practise" className="flex shrink-0 flex-wrap justify-around gap-y-4 py-6">
        {shortcuts.map(({ label, to, icon, act }) => (
          <Link
            key={to}
            to={to}
            viewTransition={fadeChange}
            onClick={playShortcut}
            className="group/shortcut flex min-w-19 flex-col items-center gap-2 text-ui-xs text-muted-foreground touch-control"
          >
            <span
              data-slot="round-button"
              className="round-act flex size-14 items-center justify-center rounded-full bg-card text-card-foreground transition-[scale] duration-120 ease-settle group-active/shortcut:scale-96 motion-reduce:group-active/shortcut:scale-100"
            >
              <NavGlyph strokeWidth={2} className={cn("size-5.5 overflow-visible", act)}>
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

interface Shortcut {
  readonly label: string;
  readonly to: string;
  readonly icon: ReactNode;
  /** The classes that move the icon in the copy that `playOnTop` makes. */
  readonly act: string;
}

function playShortcut({ currentTarget }: MouseEvent<HTMLElement>): void {
  const button = currentTarget.querySelector("[data-slot=round-button]");
  if (button instanceof HTMLElement) playOnTop(button);
}

const shortcuts = [
  {
    label: "Order food",
    to: "/food",
    icon: (
      <>
        <path d="M3 11h18a9 9 0 0 1-18 0z" />
        <path data-steam="" d="M9 3v4M13 2v5M17 4l-3 4" />
      </>
    ),
    act: "in-data-act:**:data-steam:animate-act-steam",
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
    act: "in-data-act:animate-act-coin",
  },
] as const satisfies readonly Shortcut[];
