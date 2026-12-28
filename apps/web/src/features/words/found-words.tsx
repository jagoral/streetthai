import {
  phraseGate,
  type ContentCatalog,
  type PhraseGate,
  type Voice,
  type WordSetSummary,
} from "@streetthai/content";
import { Link, type LinkProps } from "@tanstack/react-router";
import { useCallback, useId, useRef, useState, type ReactNode, type Ref } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { Clock } from "../../billing/clock.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import { LockIcon } from "../../components/lock-icon.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { FoundIn } from "../saved/list-search.ts";
import { DishPicture } from "../food/dish-picture.tsx";
import { dishListName } from "../food/dish-list-name.ts";
import { notEverything } from "../food/dish-words.ts";
import { chosenName } from "../food/taste-choice.ts";
import { phraseLink } from "../phrases/phrase-link.ts";
import { warningOf } from "../phrases/phrase-warnings.ts";
import { pricesDetail, pricesPicture, pricesTitle } from "../price-drill/prices-words.ts";
import { soundsTitle } from "../sounds/sounds-link.tsx";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { countWords } from "../topics/topic-words.ts";
import { countFound, isNothing, type Found, type FoundPhrase } from "./find-words.ts";
import { namesFood } from "./foods.ts";
import { hasLanes } from "./set-words.ts";
import { useFoundCards } from "./use-found-cards.ts";
import { WaitingWordRow, WordRow } from "./word-row.tsx";

/** What the words that were found need to show their Thai and to play. */
export interface FoundWordsSource {
  readonly content: Pick<
    ContentCatalog,
    | "hasSoundIntro"
    | "priceCount"
    | "loadWordSet"
    | "loadLists"
    | "peekLists"
    | "phrases"
    | "topics"
  >;
  readonly memory: StageMemory;
  readonly focusReturn: FocusReturn;
  readonly clock: Pick<Clock, "sleep">;
  readonly audio: AudioPlayer;
  readonly voice: Voice;
  /** The Learner's access, or `undefined` while the app does not know it. It decides what plays. */
  readonly access: ListAccess | undefined;
  readonly motion?: RideMotion | undefined;
}

export interface FoundWordsProps {
  found: Found;
  /** What the Learner looks for. */
  text: string;
  /** The list that has the field. Back from a result leads there. */
  list: FoundIn;
  source: FoundWordsSource;
  /** Whether an open phrase plays at once when it opens, as on a desktop. */
  playsPhrases?: boolean;
  /** The rows of the sets that were found. */
  children: ReactNode;
}

/**
 * The result of the field "Find a word": the words, which play in place and say which set they are from, then
 * the sets, the Topics, the phrases, which open and say which Topic they are from, and the dishes of Food. A
 * Topic whose title is exactly the text goes first, and one that only fits goes after a phrase that is the answer. The sets go
 * before the words when no word has the text itself. When nothing over them is open, the open phrases go
 * first and then the dishes, which are all free. What is locked shows no Thai and leads to the Thailand Pass,
 * and a line under the first part with a lock says so. For "food" or "menu" the page of all dishes goes
 * first, and for "spicy" the same page with that choice made. For "tones" the way to "How to read the sounds"
 * goes first, and for "prices" or "numbers" the way to "Listen to prices".
 */
export function FoundWords({
  found,
  text,
  list,
  source,
  playsPhrases = false,
  children,
}: FoundWordsProps) {
  const { content, memory, focusReturn, clock, access, ...row } = source;
  const heading = useRef<HTMLHeadingElement>(null);
  const [last, setLast] = useState<string | undefined>(undefined);
  const isOpen = (set: WordSetSummary) => phraseGate(set, access) === "open";
  const openSets = new Set(found.words.filter(({ set }) => isOpen(set)).map(({ set }) => set.id));
  const { cards, late, failed, retry } = useFoundCards({
    content,
    clock,
    memory,
    setIds: [...openSets],
  });
  const shown = found.words.flatMap(({ word }) => cards.get(word.id) ?? []);
  const lanes = hasLanes(shown);
  const tap = useCallback((_index: number, id: string) => {
    setLast(id);
    return false;
  }, []);

  const phraseGates = found.phrases.map(({ phrase }) => phraseGate(phrase, access));
  const setsFirst = found.setsFirst && found.sets.length > 0;
  const isLockedAbove = openSets.size === 0 && !(setsFirst && found.sets.some(isOpen));
  const phrasesFirst = phraseGates.includes("open") && (found.phrasesFirst || isLockedAbove);
  const isAnyLocked = (sets: readonly WordSetSummary[]) =>
    sets.some((set) => phraseGate(set, access) === "locked");
  const locked = [
    ...(isAnyLocked(found.words.map(({ set }) => set)) ? ["words"] : []),
    ...(isAnyLocked(found.sets) ? ["sets"] : []),
    ...(found.topics.some(({ topic }) => phraseGate(topic, access) === "locked") ? ["topics"] : []),
    ...(phraseGates.includes("locked") ? ["phrases"] : []),
  ];
  const topicsFirst = found.topicsFirst && !found.phrasesFirst;
  const phrasesOverTopics = found.phrasesFirst || found.hasExactPhrase;
  const firstLocked = [
    ...(topicsFirst ? ["topics"] : []),
    ...(phrasesFirst && !phrasesOverTopics ? ["topics"] : []),
    ...(phrasesFirst ? ["phrases"] : []),
    ...(setsFirst ? ["sets"] : []),
    "words",
    "sets",
    ...(phrasesOverTopics ? ["phrases", "topics"] : ["topics", "phrases"]),
  ].find((part) => locked.includes(part));
  const lockedParts = listFormat.format(locked);
  const lockLine = `${lockedParts.charAt(0).toUpperCase()}${lockedParts.slice(1)} with a lock need the paid Thailand Pass.`;
  const topics = found.topics.length > 0 && (
    <FoundPart heading="Topics" note={firstLocked === "topics" ? lockLine : undefined}>
      <ul className="@container">
        {found.topics.map(({ topic, scene }) => (
          <SilentRow
            key={scene?.id ?? topic.id}
            list="phrases"
            way={{ to: "/topics/$id", params: { id: topic.id } }}
            name={`topic/${scene?.id ?? topic.id}`}
            title={(scene ?? topic).title}
            from={scene === undefined ? countWords(topic) : topic.title}
            picture={
              <TopicPicture topic={topic.id} drawing="small" className="size-14 rounded-2xl" />
            }
            isLocked={phraseGate(topic, access) === "locked"}
            focusReturn={focusReturn}
            hasArrow={phraseGate(topic, access) === "open"}
            onOpen={() => {
              memory.foundTopic = topic.id;
              memory.findText.phrases = text;
            }}
          />
        ))}
      </ul>
    </FoundPart>
  );
  const phrases = found.phrases.length > 0 && (
    <FoundPart heading="Phrases" note={firstLocked === "phrases" ? lockLine : undefined}>
      <ul>
        {found.phrases.map(({ phrase, topic }) => (
          <PhraseFound
            key={phrase.id}
            phrase={phrase}
            topic={topic}
            gate={phraseGate(phrase, access)}
            list={list}
            focusReturn={focusReturn}
            {...(playsPhrases && { onOpen: () => memory.playNext(phrase.id) })}
          />
        ))}
      </ul>
    </FoundPart>
  );
  const topicsAndPhrases = (
    <>
      {!topicsFirst && !phrasesOverTopics && topics}
      {phrases}
      {!topicsFirst && phrasesOverTopics && topics}
    </>
  );
  const { taste } = found;
  const byTaste = taste !== undefined && (
    <FoundPart heading="Dishes" before={notEverything}>
      <ul className="@container">
        <SilentRow
          list={list}
          way={{ to: "/food" }}
          name="food"
          title={chosenName(taste.chosen)}
          from={`${taste.dishes.length} ${taste.dishes.length === 1 ? "dish" : "dishes"} in Food`}
          picture={taste.dishes.slice(0, 1).map(({ slug }) => (
            <DishPicture key={slug} slug={slug} />
          ))}
          isLocked={false}
          focusReturn={focusReturn}
          hasArrow
          onOpen={() => {
            memory.foodChoice = taste.chosen;
            memory.lastOpen.delete(dishListName);
          }}
        />
      </ul>
    </FoundPart>
  );
  const [firstDish] = found.allDishes;
  const dishes = (found.dishes.length > 0 || found.leadsToFood) && (
    <FoundPart
      heading={found.dishes.length > 0 ? "How to order" : "Dishes"}
      before={found.dishes.length > 0 ? notEverything : undefined}
    >
      <ul className="@container">
        {found.leadsToFood && firstDish !== undefined && (
          <SilentRow
            list={list}
            way={{ to: "/food" }}
            name="food"
            title="All dishes"
            from={`${found.allDishes.length} in Food`}
            picture={<DishPicture slug={firstDish.slug} />}
            isLocked={false}
            focusReturn={focusReturn}
            hasArrow
            onOpen={() => {
              memory.foodChoice = [];
            }}
          />
        )}
        {found.dishes.map(({ slug, name, description }) => (
          <SilentRow
            list={list}
            key={slug}
            way={{ to: "/food/$slug", params: { slug }, search: { list } }}
            name={`dish/${slug}`}
            title={name}
            from={description}
            picture={<DishPicture slug={slug} />}
            isLocked={false}
            focusReturn={focusReturn}
            hasArrow
          />
        ))}
      </ul>
    </FoundPart>
  );
  const sounds = found.leadsToSounds && (
    <FoundPart heading="Sounds">
      <ul>
        <SilentRow
          list={list}
          way={{ to: "/sounds" }}
          name="sounds"
          title={soundsTitle}
          from="1 min"
          isLocked={false}
          focusReturn={focusReturn}
          hasArrow
        />
      </ul>
    </FoundPart>
  );
  const prices = found.leadsToPrices && (
    <FoundPart heading="Practise listening">
      <ul className="@container">
        <SilentRow
          list={list}
          way={{ to: "/prices", search: { list } }}
          name="prices"
          title={pricesTitle}
          from={pricesDetail(access)}
          picture={
            <TopicPicture topic={pricesPicture} drawing="small" className="size-14 rounded-2xl" />
          }
          isLocked={false}
          focusReturn={focusReturn}
          hasArrow
        />
      </ul>
    </FoundPart>
  );
  const sets = found.sets.length > 0 && (
    <FoundPart heading="Sets" note={firstLocked === "sets" ? lockLine : undefined}>
      {children}
    </FoundPart>
  );

  const lineFirst = namesFood(text);
  const line = found.saysHowDishesAreFound && (
    <p
      className={cn(
        "shrink-0 px-4 pt-4.5 text-pretty",
        lineFirst ? "pb-3 text-ui-md" : "text-ui-sm text-muted-foreground",
      )}
    >
      <span>{lineFirst ? whatIsInDishes : howDishesAreFound}</span>
      {lineFirst && found.dishes.length === 0 && <Warning />}
    </p>
  );

  return (
    <>
      {sounds}
      {prices}
      {lineFirst && line}
      {byTaste}
      {found.leadsToFood && dishes}
      {topicsFirst && topics}
      {phrasesFirst && topicsAndPhrases}
      {!found.leadsToFood && isLockedAbove && dishes}
      {setsFirst && sets}
      {found.words.length > 0 && (
        <FoundPart
          heading="Words"
          ref={heading}
          note={firstLocked === "words" ? lockLine : undefined}
        >
          {failed.size > 0 && (
            <div role="alert" className="flex flex-col items-start px-4 pb-2 text-ui-sm">
              <p>The Thai words did not load.</p>
              <button
                type="button"
                onClick={() => {
                  heading.current?.focus({ preventScroll: true });
                  retry();
                }}
                className="-ml-3 min-h-11 rounded-full px-3 font-medium touch-control active:bg-muted"
              >
                Try again
              </button>
            </div>
          )}
          <ul className="word-rows @container">
            {found.words.map(({ set, word }, index) => {
              const card = cards.get(word.id);
              if (!isOpen(set) || failed.has(set.id)) {
                const isLocked = phraseGate(set, access) === "locked";
                return (
                  <SilentRow
                    list={list}
                    key={word.id}
                    way={
                      isLocked
                        ? { to: "/plans", search: { set: set.id } }
                        : { to: "/phrases/words/$id", params: { id: set.id } }
                    }
                    name={`word/${word.id}`}
                    title={word.meaning}
                    from={set.title}
                    isLocked={isLocked}
                    focusReturn={focusReturn}
                  />
                );
              }
              return card === undefined ? (
                <WaitingWordRow key={word.id} {...word} index={index} from={set.title} />
              ) : (
                <WordRow
                  key={word.id}
                  card={card}
                  from={set.title}
                  index={index}
                  isLast={word.id === last}
                  onTap={tap}
                  lanes={lanes}
                  isLate={late.has(set.id)}
                  {...alone}
                  {...row}
                />
              );
            })}
          </ul>
        </FoundPart>
      )}
      {!setsFirst && sets}
      {!phrasesFirst && topicsAndPhrases}
      {!found.leadsToFood && !isLockedAbove && dishes}
      {!lineFirst && line}
    </>
  );
}

export interface FoundStatusProps {
  /** `undefined` while the Learner looks for nothing. */
  found: Found | undefined;
  /** What the Learner looks for. */
  text: string;
}

/** Says what was found. It stands under the field all the time, because a new line is often not read. */
export function FoundStatus({ found, text }: FoundStatusProps) {
  const hasNothing = found !== undefined && isNothing(found);
  return (
    <p role="status" className={hasNothing ? "pt-3.5 pb-2 text-ui-lead text-pretty" : "sr-only"}>
      {hasNothing ? (
        <>
          Nothing found for “{text.trim()}”. <span className="inline-block">Try another word.</span>{" "}
          {found.saysHowDishesAreFound && (
            <span
              className={cn(
                "block pt-1.5",
                namesFood(text) ? "text-ui-md" : "text-ui-sm text-muted-foreground",
              )}
            >
              <span>{namesFood(text) ? whatIsInDishes : howDishesAreFound}</span>
              {namesFood(text) && <Warning />}
            </span>
          )}
        </>
      ) : (
        found && countFound(found)
      )}
    </p>
  );
}

/** What stands over dishes, for somebody who typed a food and sees none: they may look for what is safe. */
function Warning() {
  return (
    <>
      {" "}
      <span className="block pt-2">{notEverything}</span>
    </>
  );
}

/** The examples have to find dishes, because a reader takes them as the way to search. */
const byName = "by name, such as Pad Thai, or by words such as soup and noodles";

/**
 * It stands first for a food, a diet and a refusal, also over a dish that was found. It never names the food,
 * because "which dishes have shrimp", read fast, can turn into "no dishes have shrimp".
 */
const whatIsInDishes = `This search cannot tell you what is in a dish. It finds dishes ${byName}.`;

/**
 * It stands wherever a search finds no dish, whatever else it finds: "pla" is fish and finds "plane". Without
 * it, a Learner who avoids a food could think that no dish has it. Only a search that is plainly about
 * something else, such as "friend", goes without it.
 */
const howDishesAreFound = `Dishes are found ${byName}, not by what is in them.`;

const listFormat = new Intl.ListFormat("en-GB");

/** A row that Play all never touches. */
const alone = {
  step: undefined,
  turn: 0,
  isPassedOver: false,
  onHeard: () => {},
  onBroken: () => {},
};

interface FoundPartProps {
  heading: string;
  /** The heading, which takes the focus from a button that goes. */
  ref?: Ref<HTMLHeadingElement>;
  /** A line between the heading and the rows, which has to be read before them. */
  before?: string | undefined;
  /** A line under the rows, which says what a lock means. */
  note?: string | undefined;
  children: ReactNode;
}

function FoundPart({ heading, ref, before, note, children }: FoundPartProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="shrink-0 pt-4.5 lg:pt-3.5 lg:first-of-type:pt-0"
    >
      <h2
        ref={ref}
        id={headingId}
        tabIndex={-1}
        className="px-4 pb-1 text-ui-sm font-medium text-muted-foreground"
      >
        {heading}
      </h2>
      {before !== undefined && (
        <p className="px-4 pb-1.5 text-ui-sm text-pretty text-muted-foreground">{before}</p>
      )}
      {children}
      {note !== undefined && (
        <p className="px-4 pt-1.5 pb-1 text-ui-sm text-pretty text-muted-foreground">{note}</p>
      )}
    </section>
  );
}

interface PhraseFoundProps extends FoundPhrase {
  /** While it is not known whether the phrase is open, its row has no arrow and no lock. */
  gate: PhraseGate;
  list: FoundIn;
  focusReturn: FocusReturn;
  /** Hears a plain click that opens the phrase. */
  onOpen?: () => void;
}

/** A phrase that was found. It opens large, and Back leads here again. */
function PhraseFound({ phrase, topic, gate, list, focusReturn, onOpen }: PhraseFoundProps) {
  const isLocked = gate === "locked";
  const warning = warningOf(phrase);
  return (
    <SilentRow
      list={list}
      way={phraseLink(phrase.id, isLocked, list)}
      name={`phrase/${phrase.id}`}
      title={asTitle(phrase.meaning)}
      from={warning === undefined ? topic.title : `${topic.title}. ${warning}`}
      isLocked={isLocked}
      focusReturn={focusReturn}
      hasArrow={gate === "open"}
      {...(!isLocked && onOpen !== undefined && { onOpen })}
    />
  );
}

interface SilentRowProps {
  list: FoundIn;
  way: SilentWay;
  /** Its name in the list, under which it takes the focus back. */
  name: string;
  title: string;
  /** The set or the Topic it is from. */
  from: string;
  /** Its picture, which a dish may lack. The names stay under each other then. */
  picture?: ReactNode;
  isLocked: boolean;
  focusReturn: FocusReturn;
  /** Whether it opens a phrase or a dish. */
  hasArrow?: boolean;
  onOpen?: () => void;
}

type SilentWay = Pick<LinkProps, "to" | "params" | "search">;

/** A row without Thai: a word whose Thai is not here, a phrase or a dish. A locked one leads to the Thailand Pass. */
function SilentRow({
  list,
  way,
  name,
  title,
  from,
  picture,
  isLocked,
  focusReturn,
  hasArrow = false,
  onOpen,
}: SilentRowProps) {
  const opener = useOpener(focusReturn, openerIn(list, name));
  return (
    <li data-slot="silent-word-row">
      <Link
        {...way}
        ref={opener.ref}
        onClick={(event) => {
          opener.onClick(event);
          if (isPlainClick(event)) onOpen?.();
        }}
        aria-label={[title, from, ...(isLocked ? ["locked"] : [])].join(", ")}
        className="flex min-h-16 items-center rounded-[20px] py-2 pl-4 transition-colors duration-120 ease-settle wrap-anywhere touch-control hover:bg-muted active:bg-tab-pill"
      >
        {picture !== undefined && (
          <span className="mr-3 flex w-14 shrink-0 @max-[16rem]:hidden [&>svg]:size-14">
            {picture}
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("text-ui-lead", !hasArrow && "text-muted-foreground")}>{title}</span>
          <span className="text-ui-sm text-muted-foreground">{from}</span>
        </span>
        {(isLocked || hasArrow) && (
          <span className="flex size-11 shrink-0 items-center justify-center text-muted-foreground">
            {isLocked ? (
              <LockIcon className="size-4.5" />
            ) : (
              <Chevron direction="forward" className="size-5.5" />
            )}
          </span>
        )}
      </Link>
    </li>
  );
}
