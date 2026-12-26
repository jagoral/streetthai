import type { Dish, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { NavGlyph, navItems } from "../../components/nav-items.tsx";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { dishListName } from "./dish-desktop.tsx";
import { dishGroups, inMenuOrder, type DishGroup } from "./dish-groups.ts";
import { DishPlate, isSign } from "./dish-plate.tsx";
import { DishTune, type TuneSize } from "./dish-tune.tsx";
import { notEverything } from "./dish-words.ts";
import { nearestDish } from "./nearest-dish.ts";
import { orderParts } from "./order-parts.ts";

export interface FoodMenuProps {
  dishes: readonly Dish[];
  /** Tells the menu the polite word, so that a dish it opens plays in the right voice at once. */
  connection: DbConnection | undefined;
  memory: StageMemory;
}

/**
 * Food as a menu, on every screen: the dishes by kind, the star of each kind large on a tablecloth, the others on
 * plates around it. On a desktop the menu is one stop for Tab, which the arrow keys move, a dish plays when it opens,
 * and coming back the focus is on the dish that was open.
 */
export function FoodMenu({ dishes, connection, memory }: FoodMenuProps) {
  const voice = useLearnerVoice(connection);
  const isDesktop = useIsDesktop();
  const menu = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => dishGroups(dishes), [dishes]);
  const [stop, setStop] = useState(
    () => memory.lastOpen.get(dishListName) ?? inMenuOrder(dishes)[0]?.slug,
  );

  useLayoutEffect(() => {
    if (!memory.lastOpen.has(dishListName) || document.activeElement !== document.body) return;
    menu.current
      ?.querySelector<HTMLElement>('a[data-dish][tabindex="0"]')
      ?.focus({ preventScroll: true });
  }, [memory]);

  function move(event: KeyboardEvent) {
    if (!isDesktop || event.ctrlKey || event.altKey || event.metaKey) return;
    const links = [...(menu.current?.querySelectorAll<HTMLElement>("a[data-dish]") ?? [])];
    const from = links.findIndex((link) => link === document.activeElement);
    const boxes = links.map((link) => link.getBoundingClientRect());
    const next = nearestDish(boxes, from, event.key);
    if (next === undefined) return;
    event.preventDefault();
    links[next]?.focus();
  }

  const itemOf = (dish: Dish, isStar: boolean) => (
    <MenuItem
      key={dish.slug}
      dish={dish}
      isStar={isStar}
      voice={voice}
      isStop={!isDesktop || dish.slug === stop}
      onFocus={() => setStop(dish.slug)}
      onOpen={() => {
        if (isDesktop) memory.playNext(dish.slug);
      }}
    />
  );
  const large = groups.filter(({ kind }) => !smallKinds.has(kind));
  const small = groups.filter(({ kind }) => smallKinds.has(kind));

  return (
    <main className="min-h-dvh bg-background px-6 pt-[env(safe-area-inset-top,0px)] pb-(--tab-clear) text-foreground max-[359px]:px-4 lg:px-10 lg:pt-8 snug:px-14 grand:px-22 grand:pt-11">
      <header className="flex flex-col gap-x-14 gap-y-1 lg:flex-row lg:items-start lg:justify-between">
        <h1
          tabIndex={-1}
          className="flex min-h-13 items-center text-ui-xl outline-none lg:min-h-0 lg:text-[3.5rem] lg:leading-15 lg:tracking-[-0.035em] grand:text-[4.75rem] grand:leading-20.5"
        >
          Food
        </h1>
        {dishes.length > 0 && (
          <p className="max-w-140 text-ui-md text-pretty lg:pt-2.25 grand:max-w-170 grand:pt-3.5 grand:text-[1.1875rem] grand:leading-6.75">
            {notEverything}
          </p>
        )}
      </header>
      {dishes.length === 0 ? (
        <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-4">
          <NavGlyph strokeWidth={2} className="size-18 text-muted-foreground">
            {navItems.find(({ to }) => to === "/food")?.outline}
          </NavGlyph>
          <p className="text-ui-xl">No dishes yet.</p>
        </div>
      ) : (
        <>
          {groups.length > 1 && (
            <KindLinks groups={groups} menu={menu} onChoose={({ star }) => setStop(star.slug)} />
          )}
          <div ref={menu} onKeyDown={move} className="@container">
            {large.map((group, index) => (
              <MenuGroup key={group.kind} group={group} isMirrored={index % 2 === 1}>
                {itemOf}
              </MenuGroup>
            ))}
            {small.length > 0 && (
              <div className="menu-last">
                {small.map((group) => (
                  <MenuGroup key={group.kind} group={group} isSmall>
                    {itemOf}
                  </MenuGroup>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
}

/** Brings the dish that has the focus into sight, when the arrow keys went on to it on the page of a dish. */
export function showFocusedDish(): void {
  const dish = document.activeElement?.closest("a[data-dish]");
  if (dish === null || dish === undefined) return;
  const { top, bottom } = dish.getBoundingClientRect();
  if (top >= 0 && bottom <= window.innerHeight) return;
  dish.scrollIntoView({ block: "center", behavior: "instant" });
}

/** Kinds with few dishes, which share the last part of a wide page. */
const smallKinds: ReadonlySet<string> = new Set(["vegetables-sides", "sweets", "drinks"]);

interface KindLinksProps {
  readonly groups: readonly DishGroup[];
  readonly menu: RefObject<HTMLDivElement | null>;
  readonly onChoose: (group: DishGroup) => void;
}

/**
 * The kinds in one row that stays at the top. The one in sight is marked, and a press brings another one there,
 * where Tab goes on.
 */
function KindLinks({ groups, menu, onChoose }: KindLinksProps) {
  const row = useRef<HTMLElement>(null);
  const [shown, setShown] = useState<string | undefined>(groups[0]?.kind);
  const pressed = useRef(false);

  useEffect(() => {
    const look = () => {
      if (pressed.current) return;
      const sections = [...(menu.current?.querySelectorAll<HTMLElement>("section") ?? [])];
      const isAtEnd = window.innerHeight + window.scrollY >= document.body.scrollHeight - 2;
      const passed = sections.filter(
        (section) => section.getBoundingClientRect().top < window.innerHeight * 0.35,
      );
      const last = isAtEnd && window.scrollY > 0 ? sections.at(-1) : passed.at(-1);
      setShown((last ?? sections[0])?.dataset["kind"]);
    };
    const letGo = () => {
      pressed.current = false;
    };
    const listening = new AbortController();
    const options = { passive: true, signal: listening.signal };
    look();
    window.addEventListener("scroll", look, options);
    for (const type of ["wheel", "touchmove", "keydown"]) {
      window.addEventListener(type, letGo, options);
    }
    return () => listening.abort();
  }, [menu]);

  useEffect(() => {
    const pill = row.current?.querySelector<HTMLElement>('[aria-current="true"]');
    if (pill === null || pill === undefined) return;
    row.current?.scrollTo({ left: pill.offsetLeft - 48, behavior: scrollBehavior() });
  }, [shown]);

  return (
    <nav
      ref={row}
      aria-label="Kinds of food"
      className="sticky top-[env(safe-area-inset-top,0px)] z-10 -mx-6 flex scroll-px-6 gap-1 overflow-x-auto bg-background px-2.5 py-3 [scrollbar-width:none] max-[359px]:-mx-4 max-[359px]:px-0.5 lg:mx-0 lg:-ml-2.5 lg:px-0 snug:-ml-3.5"
    >
      {groups.map((group) => (
        <button
          key={group.kind}
          type="button"
          aria-current={group.kind === shown ? "true" : undefined}
          onClick={() => {
            pressed.current = true;
            setShown(group.kind);
            onChoose(group);
            menu.current
              ?.querySelector(`section[data-kind="${group.kind}"]`)
              ?.scrollIntoView({ behavior: scrollBehavior() });
          }}
          className="min-h-11 shrink-0 rounded-full px-3.5 text-ui-md lg:max-snug:px-2.5 whitespace-nowrap text-muted-foreground transition-colors duration-150 ease-settle hover:text-foreground aria-[current]:bg-tab-pill aria-[current]:font-medium aria-[current]:text-foreground forced-colors:aria-[current]:outline-2 forced-colors:aria-[current]:-outline-offset-2 grand:px-4.5 grand:text-[1.1875rem]"
        >
          {group.title}
        </button>
      ))}
    </nav>
  );
}

function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? "instant" : "smooth";
}

interface MenuGroupProps {
  readonly group: DishGroup;
  /** Whether the star stands right of the others. */
  readonly isMirrored?: boolean;
  /** Whether it shares its row with other kinds. */
  readonly isSmall?: boolean;
  readonly children: (dish: Dish, isStar: boolean) => ReactNode;
}

function MenuGroup({ group, isMirrored = false, isSmall = false, children }: MenuGroupProps) {
  const { kind, title, star, others } = group;
  return (
    <section
      data-kind={kind}
      aria-labelledby={`kind-${kind}`}
      className={cn(
        "min-w-0 scroll-mt-16 pt-4 pb-9 lg:pb-14 grand:pb-20",
        isSmall && "menu-small",
        isMirrored && "menu-mirrored",
      )}
    >
      <h2
        id={`kind-${kind}`}
        className="pb-3.5 text-[1.5rem] leading-7.5 tracking-[-0.02em] lg:pb-5.5 lg:text-[1.875rem] lg:leading-9 grand:text-[2.375rem] grand:leading-11.5"
      >
        {title}
      </h2>
      <ul className={cn("menu-plates", others.length > 4 && "menu-plates-wide")}>
        {children(star, kind !== "drinks")}
        {others.map((dish) => children(dish, false))}
      </ul>
    </section>
  );
}

interface MenuItemProps {
  readonly dish: Dish;
  readonly isStar: boolean;
  readonly voice: Voice;
  readonly isStop: boolean;
  readonly onFocus: () => void;
  readonly onOpen: () => void;
}

/** A dish that opens. Under the pointer its plate turns a little and the ball rides the tune of its name. */
function MenuItem({ dish, isStar, voice, isStop, onFocus, onOpen }: MenuItemProps) {
  const [isPointed, setIsPointed] = useState(false);
  const { slug, kind, name, description } = dish;
  const isLarge = isStar || isSign(dish);
  return (
    <li className={cn(isStar && "menu-star", isSign(dish) && "menu-sign")}>
      <Link
        to="/food/$slug"
        params={{ slug }}
        aria-label={name}
        aria-describedby={`dish-${slug}`}
        data-dish={slug}
        data-practice=""
        tabIndex={isStop ? 0 : -1}
        onFocus={onFocus}
        onClick={(event) => {
          if (isPlainClick(event)) onOpen();
        }}
        onPointerEnter={({ pointerType }) => setIsPointed(pointerType !== "touch")}
        onPointerLeave={() => setIsPointed(false)}
        className="group/dish block rounded-3xl outline-offset-6 touch-control"
      >
        {isLarge ? (
          <span data-kind={kind} data-cloth={slug} className="tablecloth menu-cloth">
            <DishPlate dish={dish} className="menu-plate" />
          </span>
        ) : (
          <DishPlate dish={dish} className="menu-plate" />
        )}
        <span className="menu-words">
          <span className="relative flex items-center gap-3">
            <span className="menu-name">{name}</span>
            {isPointed && <PointedTune dish={dish} voice={voice} isStar={isStar} />}
          </span>
          <span id={`dish-${slug}`} className="menu-description">
            {description}
          </span>
        </span>
      </Link>
    </li>
  );
}

interface PointedTuneProps {
  readonly dish: Dish;
  readonly voice: Voice;
  readonly isStar: boolean;
}

/** The tune of a dish beside its name, as wide as the room there allows. */
function PointedTune({ dish, voice, isStar }: PointedTuneProps) {
  const place = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<TuneSize | undefined>(undefined);
  const sentence = dish.sentences[voice];
  const syllables = useMemo(
    () => sentence.syllables.slice(0, orderParts(sentence).firstRow),
    [sentence],
  );
  useLayoutEffect(() => {
    const row = place.current?.parentElement;
    const name = row?.firstElementChild;
    if (row === null || row === undefined || name === null || name === undefined) return;
    const free = row.clientWidth + gutter - name.getBoundingClientRect().width - 12;
    const { step, height, line } = isStar ? tuneSizes.star : tuneSizes.plate;
    const fits = Math.max(leastStep, Math.min(step, free / syllables.length));
    setSize({ step: fits, height, line: Math.min(line, fits * 0.27) });
  }, [isStar, syllables]);
  return (
    <span ref={place} className="h-0 w-0 shrink-0">
      {size !== undefined && (
        <span className="absolute top-1/2 -translate-y-1/2">
          <DishTune syllables={syllables} size={size} />
        </span>
      )}
    </span>
  );
}

const tuneSizes = {
  star: { step: 44, height: 28, line: 8.5 },
  plate: { step: 27, height: 18, line: 5.6 },
} as const satisfies Record<string, TuneSize>;
const leastStep = 14;
const gutter = 20;
