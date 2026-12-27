import { dishTastes, type Dish, type DishTaste } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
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
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { hiddenForLikes, hiddenUnderHeadForLikes } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { dishListName } from "./dish-list-name.ts";
import { dishGroups, inMenuOrder, type DishGroup } from "./dish-groups.ts";
import { DishPlate, isWithoutPicture } from "./dish-plate.tsx";
import { FoodLikesLater } from "./food-likes-later.tsx";
import {
  foodLikesTitle,
  hasLikes,
  likedPlate,
  choiceAfterLikes,
  dishWithMeats,
  likedMeatFirst,
  likesInWords,
  forNowSays,
  meatFirstSays,
  ordersAfterLikes,
  orderInWords,
  useFoodLikes,
  type FoodLikes,
  type FoodLikesStore,
} from "./food-likes.ts";
import { keepOrders, type OrderedPlate } from "./use-dish-order.ts";
import { useShownInHistory } from "../../lib/shown-in-history.ts";
import { LivingPlate } from "./living-plate.tsx";
import { livingPlateFiles } from "./pictures/files.ts";
import { DottedWords } from "./dotted-words.tsx";
import { nearestDish } from "./nearest-dish.ts";
import { NotEverything } from "./not-everything.tsx";
import {
  aLittleSpicy,
  afterPress,
  chosenSays,
  chosenTitle,
  suiting,
  tasteChoices,
  type TasteChoice,
} from "./taste-choice.ts";
import { Chili, SideDish } from "./taste-marks.tsx";

export interface FoodMenuProps {
  dishes: readonly Dish[];
  memory: StageMemory;
  /** What the Learner likes, which Food opens with. */
  likes: FoodLikesStore;
}

/**
 * Food as a menu, on every screen: the dishes by kind, the star of each kind large on a tablecloth, the others on
 * plates around it. Above them a Learner chooses by taste, and then only the dishes that suit stand there, all
 * alike and with their taste. On a desktop the menu is one stop for Tab, which the arrow keys move, and coming back the focus is on the dish that was open.
 */
export function FoodMenu({ dishes, memory, likes: store }: FoodMenuProps) {
  const settled = useHydrated();
  const isDesktop = useIsDesktop();
  const menu = useRef<HTMLDivElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const likes = useFoodLikes(store);
  const groups = useMemo(() => dishGroups(likedMeatFirst(dishes, likes)), [dishes, likes]);
  const shown = useShownInHistory("likes");
  const [picked, setChosen] = useState(memory.foodChoice);
  const isOpenedByLikes = picked === undefined && likes.tastes.length > 0;
  const chosen = picked ?? likes.tastes;
  const found = useMemo(
    () => likedMeatFirst(suiting(inMenuOrder(dishes), chosen), likes),
    [dishes, chosen, likes],
  );
  const [lastStop, setStop] = useState(() => memory.lastOpen.get(dishListName));
  const own = isOpenedByLikes ? ownDish(dishes, found, likes) : undefined;
  const listed = own === undefined ? found : [own, ...found];
  const stop = listed.some(({ slug }) => slug === lastStop) ? lastStop : listed[0]?.slug;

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

  function choose(next: readonly TasteChoice[]) {
    memory.foodChoice = next;
    setChosen(next);
    const start = (menu.current?.offsetTop ?? 0) - (choices.current?.offsetHeight ?? 0);
    if (window.scrollY > start) window.scrollTo({ top: start, behavior: "instant" });
  }

  function like(next: FoodLikes) {
    const choice = choiceAfterLikes(picked, likes, next);
    memory.foodChoice = choice;
    keepOrders(memory.dishOrders, ordersAfterLikes(memory.dishOrders, likes, next));
    setChosen(choice);
    store.set(next);
  }

  const itemOf = (dish: Dish, isStar: boolean) => (
    <MenuItem
      key={dish.slug}
      dish={dish}
      isStar={isStar}
      isStop={!isDesktop || dish.slug === stop}
      withTaste={chosen.length > 0}
      order={memory.dishOrders.get(dish.slug) ?? likedPlate(dish.slug, likes)}
      onFocus={() => setStop(dish.slug)}
    />
  );
  const large = groups.filter(({ kind }) => !smallKinds.has(kind));
  const small = groups.filter(({ kind }) => smallKinds.has(kind));

  return (
    <main
      data-settled={settled}
      className={cn(
        "min-h-dvh bg-background px-6 pt-[env(safe-area-inset-top,0px)] pb-(--tab-clear) text-foreground max-[359px]:px-4 lg:px-10 lg:pt-8 snug:px-14 grand:px-22 grand:pt-11",
        hiddenUnderHeadForLikes,
      )}
    >
      <header>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h1
            tabIndex={-1}
            className="flex min-h-13 items-center text-ui-xl outline-none lg:min-h-0 lg:text-[3.5rem] lg:leading-15 lg:tracking-[-0.035em] grand:text-[4.75rem] grand:leading-20.5"
          >
            Food
          </h1>
          {dishes.length > 0 && (
            <button
              type="button"
              onClick={() => shown.onOpenChange(true)}
              className="min-h-11 text-ui-md font-medium underline underline-offset-4 lg:text-ui-lead"
            >
              {foodLikesTitle}
            </button>
          )}
        </div>
        {dishes.length > 0 && (
          <p
            data-settled={settled}
            className={cn(
              "pb-2 text-ui-lead text-pretty lg:pt-1 lg:pb-0 lg:text-ui-lead-lg grand:text-[1.4375rem] grand:leading-7.75",
              hiddenForLikes,
            )}
          >
            {hasLikes(likes)
              ? [
                  `You like: ${likesInWords(likes)}.`,
                  meatFirstSays(dishes, likes),
                  forNowSays(picked, likes),
                ]
                  .join(" ")
                  .trim()
              : "Open a dish to learn how to order it in Thai."}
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
          <FoodLikesLater {...shown} likes={likes} onChange={like} />
          <TasteRow row={choices} chosen={chosen} onChoose={choose} />
          {chosen.length === 0 && groups.length > 1 && (
            <KindLinks
              groups={groups}
              menu={menu}
              onChoose={({ kind, star }) => {
                setStop(star.slug);
                if (isDesktop) return;
                menu.current
                  ?.querySelector<HTMLElement>(`#kind-${kind}`)
                  ?.focus({ preventScroll: true });
              }}
            />
          )}
          <div ref={menu} onKeyDown={move} className="@container">
            {own !== undefined && (
              <section aria-labelledby="own-dish" className="pt-5 lg:pt-7">
                <h2
                  id="own-dish"
                  className="pb-3.5 text-[1.5rem] leading-7.5 tracking-[-0.02em] lg:text-[1.875rem] lg:leading-9 grand:text-[2.375rem] grand:leading-11.5"
                >
                  Your pad kra pao
                </h2>
                <p className="-mt-2.5 pb-4 text-ui-md text-pretty lg:text-ui-lead">
                  Usually spicy. It stands here because you can choose its meat.
                </p>
                <ul className="menu-plates menu-plates-wide">{itemOf(own, !isDesktop)}</ul>
              </section>
            )}
            {chosen.length > 0 ? (
              <ChosenDishes
                chosen={chosen}
                count={found.length}
                littleSpicy={aLittleSpicy(inMenuOrder(dishes), chosen)}
                onClear={() => choose([])}
              >
                {found.map((dish) => itemOf(dish, false))}
              </ChosenDishes>
            ) : (
              <>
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
              </>
            )}
          </div>
          <NotEverything className="max-w-170 pt-8 grand:text-ui-md" />
        </>
      )}
    </main>
  );
}

/** Pad kra pao with the meat that somebody likes, when it does not have the taste that Food opens with. */
function ownDish(
  dishes: readonly Dish[],
  found: readonly Dish[],
  { meat }: FoodLikes,
): Dish | undefined {
  if (meat === undefined || found.some(({ slug }) => slug === dishWithMeats)) return undefined;
  return dishes.find(({ slug }) => slug === dishWithMeats);
}

interface TasteRowProps {
  readonly row: RefObject<HTMLDivElement | null>;
  readonly chosen: readonly TasteChoice[];
  readonly onChoose: (chosen: readonly TasteChoice[]) => void;
}

/**
 * The choices by taste, which work together, except that spicy and not spicy take each other's place. The row
 * stays at the top as long as something is chosen, so that the way back is always in sight.
 */
function TasteRow({ row, chosen, onChoose }: TasteRowProps) {
  return (
    <div
      ref={row}
      role="group"
      aria-label="Choose by taste"
      className={cn(
        "-mx-6 flex flex-wrap items-center gap-2 bg-background px-6 pt-3 pb-2 max-[429px]:gap-1.5 max-[359px]:-mx-4 max-[359px]:px-4 max-[339px]:gap-1 lg:mx-0 lg:px-0 lg:pt-5",
        chosen.length > 0 && "sticky top-[env(safe-area-inset-top,0px)] z-10",
      )}
    >
      {tasteChoices.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          aria-pressed={chosen.includes(id)}
          data-taste-choice=""
          onClick={() => onChoose(afterPress(chosen, id))}
          className="flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-border bg-card px-4.5 text-ui-md font-medium text-card-foreground transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 motion-reduce:active:scale-100 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground forced-colors:aria-pressed:outline-2 max-[429px]:gap-1 max-[429px]:px-3.5 max-[429px]:aria-pressed:px-2.5 max-[339px]:px-2.5 lg:h-12 lg:px-5.5 lg:text-ui-lead"
        >
          {id === "spicy" && <Chili className="size-4.5" />}
          {name}
          {chosen.includes(id) && (
            <span aria-hidden="true" className="max-[339px]:hidden">
              ×
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

interface ChosenDishesProps {
  readonly chosen: readonly TasteChoice[];
  readonly count: number;
  readonly littleSpicy: readonly Dish[];
  readonly onClear: () => void;
  readonly children: ReactNode;
}

/** The dishes that suit, under what the choice promises and the way back to all of them. */
function ChosenDishes({ chosen, count, littleSpicy, onClear, children }: ChosenDishesProps) {
  return (
    <section aria-labelledby="chosen-dishes" className="pt-5 pb-9 lg:pt-7 lg:pb-14">
      <h2
        id="chosen-dishes"
        aria-live="polite"
        className="text-[1.5rem] leading-7.5 tracking-[-0.02em] text-balance lg:text-[1.875rem] lg:leading-9 grand:text-[2.375rem] grand:leading-11.5"
      >
        {chosenTitle(chosen, count)}
      </h2>
      <p className="pt-1 pb-5 text-ui-md text-pretty lg:max-w-240 lg:pb-7 lg:text-ui-lead">
        {chosenSays(chosen)}{" "}
        <button
          type="button"
          onClick={() => {
            document
              .querySelector<HTMLElement>('[data-taste-choice][aria-pressed="true"]')
              ?.focus({ preventScroll: true });
            onClear();
          }}
          className="font-semibold whitespace-nowrap underline underline-offset-4 touch-control"
        >
          Show all dishes
        </button>
      </p>
      <ul className="menu-plates menu-plates-wide">{children}</ul>
      {littleSpicy.length > 0 && (
        <LittleSpicy dishes={littleSpicy} isOnly={chosen.includes("spicy")} />
      )}
    </section>
  );
}

interface LittleSpicyProps {
  readonly dishes: readonly Dish[];
  /** Whether the list is of spicy dishes, for which these are not spicy enough. */
  readonly isOnly: boolean;
}

/** Names the dishes that are missing from the list, so that nobody looks for them in vain. */
function LittleSpicy({ dishes, isOnly }: LittleSpicyProps) {
  return (
    <div className="pt-7 text-ui-md lg:pt-9 lg:text-ui-lead">
      <p id="little-spicy" className="text-pretty text-muted-foreground">
        Not in this list, because they are {isOnly && "only "}a little spicy:
      </p>
      <ul aria-labelledby="little-spicy" className="flex flex-wrap gap-x-4.5">
        {dishes.map(({ slug, name }) => (
          <li key={slug}>
            <Link
              to="/food/$slug"
              params={{ slug }}
              className="inline-flex min-h-11 items-center font-medium underline decoration-1 underline-offset-3 touch-control"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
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
 * where Tab goes on: from its heading where every dish is a stop, else at its first dish.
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
      const inColumn = sections.filter(({ offsetLeft }) => offsetLeft === sections[0]?.offsetLeft);
      const passed = inColumn.filter(
        (section) => section.getBoundingClientRect().top < window.innerHeight * 0.35,
      );
      const last = isAtEnd && window.scrollY > 0 ? inColumn.at(-1) : passed.at(-1);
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
      className="sticky top-[env(safe-area-inset-top,0px)] z-10 -mx-6 flex scroll-px-6 gap-1 overflow-x-auto bg-background px-2.5 py-3 [scrollbar-width:none] max-[359px]:-mx-4 max-[359px]:px-0.5 lg:-mx-1.5 lg:px-0 lg:max-snug:gap-0 snug:mr-0 snug:-ml-3.5"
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
          className="min-h-11 shrink-0 rounded-full px-3.5 text-ui-md lg:max-snug:px-1.5 whitespace-nowrap text-muted-foreground transition-colors duration-150 ease-settle hover:text-foreground aria-[current]:font-semibold aria-[current]:text-foreground forced-colors:aria-[current]:outline-2 forced-colors:aria-[current]:-outline-offset-2 grand:px-4.5 grand:text-[1.1875rem]"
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
        tabIndex={-1}
        className="pb-3.5 outline-none text-[1.5rem] leading-7.5 tracking-[-0.02em] lg:pb-5.5 lg:text-[1.875rem] lg:leading-9 grand:text-[2.375rem] grand:leading-11.5"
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
  readonly isStop: boolean;
  /** Whether all words of its taste stand under its name. Else only what can be hot stands there. */
  readonly withTaste: boolean;
  /** What its order asks for now, from what the Learner likes or chose. */
  readonly order: OrderedPlate;
  readonly onFocus: () => void;
}

interface TasteWordsProps {
  readonly id: string;
  readonly taste: DishTaste;
}

/** What a dish is like. A row breaks only between two words. What is hot beside a mild dish has its own row. */
function TasteWords({ id, taste }: TasteWordsProps) {
  const [first = "", ...others] = taste.words;
  return (
    <span id={id} className="block pt-0.5 text-ui-md font-medium grand:text-ui-lead">
      <DottedWords words={[first.charAt(0).toUpperCase() + first.slice(1), ...others]} />
      <HotWithIt taste={taste} />
    </span>
  );
}

/** In the whole menu only what can be hot, so that a dish without a word here is a mild one. */
function HeatWords({ id, taste }: TasteWordsProps) {
  const { heat, words, hotBeside, isPeppery } = taste;
  const isMild = heat === "not-spicy";
  if (isMild && hotBeside === undefined && !isPeppery) return null;
  return (
    <span id={id} className="block pt-0.5 text-ui-md font-medium grand:text-ui-lead">
      {isMild ? (
        <HotWithIt taste={taste} />
      ) : (
        <>
          <Chili className="mr-1 size-[1.05em] -translate-y-[0.08em]" />
          <span className="inline-block first-letter:uppercase">{words[0]}</span>
        </>
      )}
    </span>
  );
}

/** What can taste hot with a mild dish, each in its own row. */
function HotWithIt({ taste: { hotBeside, isPeppery } }: Pick<TasteWordsProps, "taste">) {
  return (
    <>
      {hotBeside !== undefined && (
        <span className="block text-balance">
          {" "}
          <SideDish className="mr-1 size-[1.05em] -translate-y-[0.08em]" />
          {hotOnTheSide[hotBeside]}
        </span>
      )}
      {isPeppery && <span className="block"> Often peppery</span>}
    </>
  );
}

const hotOnTheSide = {
  sauce: "Spicy side sauce",
  chilies: "Hot chilies beside it",
  "chili-powder": "Chili powder beside it",
} as const;

function asksNothing({ chosen, meat }: OrderedPlate): boolean {
  return chosen.length === 0 && meat === undefined;
}

/** A dish that opens. Under the pointer its plate turns a little. One without a true picture is a card of words. */
function MenuItem({ dish, isStar, isStop, withTaste, order, onFocus }: MenuItemProps) {
  const { slug, kind, name, description } = dish;
  const hasPlate = !isWithoutPicture(dish);
  const taste = dishTastes[slug];
  const plate =
    asksNothing(order) || !(slug in livingPlateFiles) ? (
      <DishPlate dish={dish} className="menu-plate" />
    ) : (
      <LivingPlate dish={dish} {...order} className="menu-plate" />
    );
  const asks = orderInWords(order);
  return (
    <li className={cn(isStar && "menu-star", !hasPlate && "menu-text")}>
      <Link
        to="/food/$slug"
        params={{ slug }}
        aria-label={name}
        aria-describedby={`taste-${slug} dish-${slug} asks-${slug}`}
        data-dish={slug}
        data-kind={isStar ? kind : undefined}
        tabIndex={isStop ? 0 : -1}
        onFocus={onFocus}
        className="group/dish block scroll-mt-20 scroll-mb-4 rounded-3xl outline-offset-6 touch-control"
      >
        {isStar ? (
          <span data-kind={kind} data-cloth={slug} className="tablecloth menu-cloth">
            {plate}
          </span>
        ) : (
          hasPlate && plate
        )}
        <span className="menu-words">
          <span className="menu-name">{name}</span>
          {taste !== undefined &&
            (withTaste ? (
              <TasteWords id={`taste-${slug}`} taste={taste} />
            ) : (
              <HeatWords id={`taste-${slug}`} taste={taste} />
            ))}
          <span id={`dish-${slug}`} className="menu-description">
            {description}
          </span>
          {asks !== "" && (
            <span
              id={`asks-${slug}`}
              className="block pt-1 text-ui-md font-medium text-pretty grand:text-ui-lead"
            >
              You ask for: {asks}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
