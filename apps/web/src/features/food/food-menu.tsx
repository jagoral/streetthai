import type { Dish, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { NavGlyph, navItems } from "../../components/nav-items.tsx";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { dishListName } from "./dish-desktop.tsx";
import { DishTune, type TuneSize } from "./dish-tune.tsx";
import { orderParts } from "./order-parts.ts";

export interface FoodMenuProps {
  dishes: readonly Dish[];
  /** Tells the menu the polite word, so that a dish it opens plays in the right voice at once. */
  connection: DbConnection | undefined;
  memory: StageMemory;
}

/**
 * Food on a desktop: every dish at once down three columns, each with the tune of its own words. The
 * menu is one stop for Tab, which the arrow keys move. A dish opens beside the list and plays. Coming
 * back, the focus is on the dish that was open.
 */
export function FoodMenu({ dishes, connection, memory }: FoodMenuProps) {
  const voice = useLearnerVoice(connection);
  const window = useStageWindow();
  const list = useRef<HTMLUListElement>(null);
  const [stop, setStop] = useState(() => {
    const last = memory.lastOpen.get(dishListName);
    return Math.max(
      0,
      dishes.findIndex(({ slug }) => slug === last),
    );
  });
  const rows = Math.ceil(dishes.length / columns);
  const top = menuTop(window);
  const rowHeight = Math.floor((window.height - top - 28) / Math.max(rows, leastRows));

  useLayoutEffect(() => {
    if (!memory.lastOpen.has(dishListName) || document.activeElement !== document.body) return;
    list.current?.querySelector<HTMLElement>('a[tabindex="0"]')?.focus();
  }, [memory]);

  function move(event: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rows, ArrowLeft: -rows }[event.key];
    if (step === undefined || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    list.current?.querySelectorAll("a")[stop + step]?.focus();
  }

  if (dishes.length === 0) {
    return (
      <MenuFrame>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-19">
          <NavGlyph strokeWidth={2} className="size-18 text-muted-foreground">
            {navItems.find(({ to }) => to === "/food")?.outline}
          </NavGlyph>
          <p className="text-ui-xl">No dishes yet.</p>
        </div>
      </MenuFrame>
    );
  }

  return (
    <MenuFrame note="Pick a dish. Each line shows how your voice moves, each colour is one of the five tones.">
      <ul
        ref={list}
        onKeyDown={move}
        className="-mx-4 grid shrink-0 grid-flow-col grid-cols-3 pb-7"
        style={{
          marginTop: `${(top - titleBottom) / 16}rem`,
          gridTemplateRows: `repeat(${rows}, minmax(${Math.max(leastRowHeight, rowHeight) / 16}rem, auto))`,
        }}
      >
        {dishes.map((dish, index) => (
          <MenuItem
            key={dish.slug}
            dish={dish}
            voice={voice}
            window={window}
            isStop={index === stop}
            onFocus={() => setStop(index)}
            onOpen={() => {
              memory.playNext(dish.slug);
            }}
          />
        ))}
      </ul>
    </MenuFrame>
  );
}

const columns = 3;
const leastRows = 10;
const leastRowHeight = 44;
const titleBottom = 76;

function menuTop({ height }: StageWindow): number {
  if (height <= 800) return 108;
  return height < 1000 ? 124 : 148;
}

interface MenuFrameProps {
  note?: string;
  children: ReactNode;
}

function MenuFrame({ note, children }: MenuFrameProps) {
  return (
    <main className="flex h-dvh flex-col overflow-y-auto bg-background px-10 pt-8 text-foreground snug:px-14 grand:px-22">
      <header className="flex shrink-0 items-baseline gap-4">
        <h1 tabIndex={-1} className="text-ui-title outline-none">
          Food
        </h1>
        {note !== undefined && (
          <p className="text-ui-md text-muted-foreground grand:text-ui-lead-lg">{note}</p>
        )}
      </header>
      {children}
    </main>
  );
}

interface MenuItemProps {
  dish: Dish;
  voice: Voice;
  window: StageWindow;
  isStop: boolean;
  onFocus: () => void;
  onOpen: () => void;
}

function MenuItem({ dish, voice, window, isStop, onFocus, onOpen }: MenuItemProps) {
  const [isPointed, setIsPointed] = useState(false);
  const sentence = dish.sentences[voice];
  const tune = useMemo(
    () => sentence.syllables.slice(0, orderParts(sentence).firstRow),
    [sentence],
  );
  const { word, gap, size } = menuSize(window);
  const free = columnWidth(window) - 32 - gap - dish.name.length * word * letterWidth;
  const growth = Math.max(1, Math.min(largestGrowth, free / (tune.length * size.step)));

  return (
    <li className="flex">
      <Link
        to="/food/$slug"
        params={{ slug: dish.slug }}
        aria-label={dish.name}
        data-practice=""
        tabIndex={isStop ? 0 : -1}
        onFocus={onFocus}
        onClick={(event) => {
          if (isPlainClick(event)) onOpen();
        }}
        onPointerEnter={({ pointerType }) => setIsPointed(pointerType !== "touch")}
        onPointerLeave={() => setIsPointed(false)}
        className="flex min-w-0 flex-1 items-center rounded-full pl-4 transition-colors duration-120 ease-settle hover:bg-tab-pill forced-colors:hover:outline-1"
        style={{ gap: `${gap / 16}rem` }}
      >
        <span
          className="min-w-0 leading-[1.25] font-medium tracking-[-0.02em] wrap-anywhere"
          style={{ fontSize: `${word / 16}rem` }}
        >
          {dish.name}
        </span>
        <DishTune syllables={tune} size={size} growth={growth} riding={isPointed} />
      </Link>
    </li>
  );
}

const letterWidth = 0.55;
const largestGrowth = 1.6;

interface MenuSize {
  readonly word: number;
  readonly gap: number;
  readonly size: TuneSize;
}

function menuSize({ width }: StageWindow): MenuSize {
  if (width < 1200) return sizes.narrow;
  if (width < 1400) return sizes.snug;
  return width < 1800 ? sizes.roomy : sizes.grand;
}

const sizes = {
  narrow: { word: 22, gap: 12, size: { step: 18, height: 14, line: 5 } },
  snug: { word: 28, gap: 12, size: { step: 20, height: 16, line: 5.5 } },
  roomy: { word: 28, gap: 18, size: { step: 28, height: 20, line: 7 } },
  grand: { word: 34, gap: 24, size: { step: 38, height: 27, line: 9.5 } },
} as const satisfies Record<string, MenuSize>;

function columnWidth({ width }: StageWindow): number {
  const side = width < 1200 ? 40 : width < 1800 ? 56 : 88;
  return (width - 96 - 2 * side + 32) / columns;
}
