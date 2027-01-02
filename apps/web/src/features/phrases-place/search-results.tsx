import {
  phraseGate,
  type ContentCatalog,
  type ReplyMeanings,
  type Voice,
} from "@streetthai/content";
import { phrasePlace } from "@streetthai/content/phrase-places";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { DEFAULT_REPLY_VOICE } from "../phrases/phrase-voices.tsx";
import { DishPicture } from "../food/dish-picture.tsx";
import { dishListName } from "../food/dish-list-name.ts";
import { notEverything } from "../food/dish-words.ts";
import { NotEverything } from "../food/not-everything.tsx";
import { chosenName } from "../food/taste-choice.ts";
import { pageGate } from "../lines/line-gate.ts";
import { LockedLineRow, ReplyRow } from "../lines/line-row.tsx";
import { useRowLines } from "../lines/use-row-lines.ts";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { soundsTitle } from "../sounds/sounds-link.tsx";
import { where } from "../three-places/where.ts";
import { buildUpLink, countWords } from "../topics/topic-words.ts";
import { howDishesAreFound, whatIsInDishes } from "../words/dish-search-words.ts";
import type { Found } from "../words/find-words.ts";
import { namesFood } from "../words/foods.ts";
import { countSetWords } from "../words/set-words.ts";
import {
  countFoundInPlace,
  findInPlace,
  hasNothing,
  suggestionFor,
  type FoundReply,
  type FoundInPlace,
} from "./find-in-place.ts";
import { LineList } from "./line-list.tsx";
import { LinkRow } from "./link-row.tsx";
import { allDishes, phrasesName, practiseName, yourLines } from "./phrases-words.ts";
import { PlaceRow } from "./place-row.tsx";
import { practicesOf } from "./practices.ts";
import { LettersSign, RowPicture, RowSetPicture } from "./row-pictures.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface SearchResultsProps {
  found: FoundInPlace;
  text: string;
  place: PhrasesPlace;
}

export function useFoundInPlace(
  found: Found | undefined,
  text: string,
  { access, lines, phrases }: PhrasesPlace,
): FoundInPlace | undefined {
  const { content } = useRouteContext({ from: "__root__" });
  const replies = useReplies(content, found !== undefined);
  const ownIds = useMemo(() => [...new Set([...lines.learned, ...lines.taught])], [lines]);
  const { lineOf } = useRowLines(
    found === undefined ? none : ownIds.filter((id) => !phrases.has(id)),
  );
  if (found === undefined) return undefined;
  return findInPlace(found, text, {
    own: ownIds.flatMap((id) => {
      const meaning = phrases.get(id)?.meaning ?? lineOf(id)?.meaning;
      return meaning === undefined ? [] : [{ id, meaning }];
    }),
    replies,
    practices: practicesOf(content),
    buildUps: content.topics.flatMap(({ scenes }) => scenes.flatMap(({ buildUps }) => buildUps)),
    isOpen: (id) => {
      const phrase = phrases.get(id);
      return phrase !== undefined && pageGate(phrase, access, lines) === "open";
    },
  });
}

/** What was found, in groups: the own lines first, and nothing that fits is left out. */
export function SearchResults({ found, text, place }: SearchResultsProps) {
  const { content, stage } = useRouteContext({ from: "__root__" });
  const { access, listAccess } = place;
  const { library } = found;
  const titleOf = (topicId: string) => content.topics.find(({ id }) => id === topicId)?.title;
  const lockedNote = (topicId: string) => withPass(titleOf(topicId));
  const isOpenSet = (set: FoundInPlace["sets"][number]) => phraseGate(set, access) === "open";
  const isLocked = (one: Parameters<typeof phraseGate>[0]) =>
    phraseGate(one, listAccess) === "locked";
  const [openWords, lockedWords] = [
    found.words.filter(({ set }) => isOpenSet(set)),
    found.words.filter(({ set }) => !isOpenSet(set)),
  ];
  const saysHow = library.saysHowDishesAreFound;
  return (
    <div className="pb-4">
      {saysHow && namesFood(text) && (
        <p className="pt-5 text-ui-md text-pretty">
          {whatIsInDishes} <span className="block pt-2">{notEverything}</span>
        </p>
      )}
      {found.yours.length > 0 && (
        <Group title={yourLines}>
          <LineList ids={found.yours} place={place} from={phrasesName} search={asFound} />
        </Group>
      )}
      {found.phrases.length > 0 && (
        <Group title="Phrases">
          <Shortened items={found.phrases}>
            {(shown) => (
              <LineList
                ids={shown.map(({ phrase }) => phrase.id)}
                place={place}
                from={phrasesName}
                search={asFound}
                lockedNote={lockedNote}
              />
            )}
          </Shortened>
        </Group>
      )}
      <FoundDishes library={library} />
      {found.replies.length > 0 && (
        <Group title="Answers you may hear">
          <Shortened items={found.replies}>
            {(shown) => <Replies replies={shown} place={place} noteOf={lockedNote} />}
          </Shortened>
        </Group>
      )}
      {found.practices.length + found.buildUps.length > 0 && (
        <Group title={practiseName}>
          <ul>
            {found.practices.map(({ id, way, picture, title, detail }) => (
              <LinkRow
                key={id}
                name={id}
                from={phrasesName}
                way={way}
                picture={<RowPicture topic={picture} />}
                title={title}
                detail={detail}
              />
            ))}
            {found.buildUps.map((buildUp) => (
              <LinkRow
                key={buildUp.id}
                name={`build/${buildUp.id}`}
                from={phrasesName}
                way={buildUpLink(buildUp, isLocked(buildUp))}
                title={`“${buildUp.meaning}”`}
                detail="Build a sentence, word by word"
                isLocked={isLocked(buildUp)}
              />
            ))}
          </ul>
        </Group>
      )}
      {library.topics.length > 0 && (
        <Group title="Topics">
          <ul>
            {library.topics.map(({ topic, scene }) => (
              <LinkRow
                key={scene?.id ?? topic.id}
                name={`topic/${scene?.id ?? topic.id}`}
                from={phrasesName}
                way={{ to: where.topic, params: { id: topic.id } }}
                picture={<RowPicture topic={topic.id} />}
                title={(scene ?? topic).title}
                detail={scene === undefined ? countWords(topic) : topic.title}
                end={isLocked(topic) ? "Pass" : undefined}
                isLocked={isLocked(topic)}
                onOpen={() => {
                  stage.foundTopic = topic.id;
                }}
              />
            ))}
          </ul>
        </Group>
      )}
      {found.sets.length > 0 && (
        <Group title="Sets">
          <ul>
            {found.sets.map((set) => (
              <LinkRow
                key={set.id}
                name={`set/${set.id}`}
                from={phrasesName}
                way={{ to: "/phrases/words/$id", params: { id: set.id } }}
                picture={<RowSetPicture setId={set.id} />}
                title={set.title}
                detail={countSetWords(set)}
                end={isLocked(set) ? "Pass" : undefined}
                isLocked={isLocked(set)}
              />
            ))}
          </ul>
        </Group>
      )}
      {found.words.length > 0 && (
        <Group title="Words">
          <Shortened items={openWords}>
            {(shown) => (
              <LineList ids={shown.map(({ word }) => word.id)} place={place} from={phrasesName} />
            )}
          </Shortened>
          <Shortened items={lockedWords}>
            {(shown) => (
              <ul>
                {shown.map(({ word, set }) => (
                  <LockedLineRow
                    key={word.id}
                    line={word}
                    setId={set.id}
                    note={withPass(set.title)}
                    from={phrasesName}
                    isLocked={isLocked(set)}
                  />
                ))}
              </ul>
            )}
          </Shortened>
        </Group>
      )}
      {library.leadsToSounds && (
        <Group title="Sounds">
          <ul>
            <LinkRow
              name="sounds"
              from={phrasesName}
              way={{ to: "/sounds" }}
              picture={<LettersSign />}
              title={soundsTitle}
              detail="the tones, the colours, four new letters"
            />
          </ul>
        </Group>
      )}
      {saysHow && !namesFood(text) && (
        <p className="pt-5 text-ui-sm text-pretty text-muted-foreground">{howDishesAreFound}</p>
      )}
    </div>
  );
}

export interface SearchStatusProps {
  /** `undefined` while the Learner looks for nothing. */
  found: FoundInPlace | undefined;
  text: string;
}

/** Says what was found, and shows it when that is nothing. */
export function SearchStatus({ found, text }: SearchStatusProps) {
  const isEmpty = found !== undefined && hasNothing(found);
  return (
    <div role="status" className={isEmpty ? "pt-7" : "sr-only"}>
      {isEmpty ? (
        <NoResult text={text.trim()} saysHow={found.library.saysHowDishesAreFound} />
      ) : (
        found && countFoundInPlace(found)
      )}
    </div>
  );
}

interface NoResultProps {
  text: string;
  saysHow: boolean;
}

function NoResult({ text, saysHow }: NoResultProps) {
  const isFood = namesFood(text);
  const suggestion = suggestionFor(text);
  return (
    <>
      <p className="text-ui-xl text-balance">Nothing found for “{text}”</p>
      <p className="pt-2 pb-3.5 text-ui-lead text-balance text-muted-foreground">
        {isFood && whatIsInDishes}
        {!isFood && `Try another word${suggestion ? `, such as ${suggestion.word}` : ""}.`}
      </p>
      {isFood && (
        <p className="flex gap-3 rounded-[1.25rem] bg-card px-3.5 py-3 text-ui-note text-card-foreground">
          <WarningIcon className="size-5.5 shrink-0" />
          {notEverything}
        </p>
      )}
      {!isFood && saysHow && (
        <p className="pb-3.5 text-ui-sm text-pretty text-muted-foreground">{howDishesAreFound}</p>
      )}
    </>
  );
}

/** The place that fits, when a search has found nothing and one does. */
export function NothingFound({ text, place }: Omit<SearchResultsProps, "found">) {
  const suggestion = suggestionFor(text);
  if (suggestion === undefined || namesFood(text)) return null;
  return (
    <ul>
      <PlaceRow shown={phrasePlace(suggestion.place)} place={place} from={phrasesName} />
    </ul>
  );
}

interface FoundDishesProps {
  library: Found;
}

function FoundDishes({ library }: FoundDishesProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const { allDishes: everyDish, dishes, leadsToFood, taste } = library;
  const [first] = everyDish;
  if (dishes.length === 0 && !leadsToFood && taste === undefined) return null;
  return (
    <Group title="Dishes">
      <NotEverything className="pb-1.5" />
      <ul>
        {taste !== undefined && (
          <LinkRow
            name="taste"
            from={phrasesName}
            way={{ to: where.dishes }}
            picture={taste.dishes.slice(0, 1).map(({ slug }) => (
              <RowDish key={slug} slug={slug} />
            ))}
            title={chosenName(taste.chosen)}
            detail={`${taste.dishes.length} ${taste.dishes.length === 1 ? "dish" : "dishes"}`}
            onOpen={() => {
              stage.foodChoice = taste.chosen;
              stage.lastOpen.delete(dishListName);
            }}
          />
        )}
        {leadsToFood && first !== undefined && (
          <LinkRow
            name="food"
            from={phrasesName}
            way={{ to: where.dishes }}
            picture={<RowDish slug={first.slug} />}
            title={allDishes}
            detail={`${everyDish.length} dishes`}
            onOpen={() => {
              stage.foodChoice = [];
            }}
          />
        )}
        {dishes.map(({ slug, name, description }) => (
          <LinkRow
            key={slug}
            name={`dish/${slug}`}
            from={phrasesName}
            way={{ to: where.dish, params: { slug } }}
            picture={<RowDish slug={slug} />}
            title={name}
            detail={description}
          />
        ))}
      </ul>
    </Group>
  );
}

interface RowDishProps {
  slug: string;
}

function RowDish({ slug }: RowDishProps) {
  return <DishPicture slug={slug} className="size-11 max-[374px]:size-11" />;
}

interface RepliesProps {
  replies: readonly FoundReply[];
  place: PhrasesPlace;
  noteOf: (topicId: string) => string;
}

function Replies({ replies, place: { access, phrases }, noteOf }: RepliesProps) {
  const { clock, content, stage } = useRouteContext({ from: "__root__" });
  const voice: Voice = stage.replyVoice ?? DEFAULT_REPLY_VOICE;
  const { cardOf } = usePhraseCards(
    content,
    [...new Set(replies.flatMap(({ phraseId, isOpen }) => (isOpen ? [phraseId] : [])))],
    clock,
  );
  return (
    <ul>
      {replies.map(({ id, phraseId, meaning, isOpen }) => {
        const phrase = phrases.get(phraseId);
        if (!isOpen) {
          return (
            <LockedLineRow
              key={id}
              line={{ id, meaning }}
              phraseId={phraseId}
              note={noteOf(phrase?.topicId ?? "")}
              from={phrasesName}
              isLocked={access !== undefined}
            />
          );
        }
        const index = Number(id.slice(id.indexOf("#") + 1)) - 1;
        const heard = cardOf(phraseId)?.replyVariants[index]?.lines[voice];
        return <ReplyRow key={id} line={{ id, meaning, heard }} />;
      })}
    </ul>
  );
}

interface ShortenedProps<Item> {
  items: readonly Item[];
  children: (shown: readonly Item[]) => ReactNode;
}

function Shortened<Item>({ items, children }: ShortenedProps<Item>) {
  const [isWhole, setIsWhole] = useState(false);
  const isLong = items.length > mostAtFirst + 2;
  if (items.length === 0) return null;
  return (
    <>
      {children(isLong && !isWhole ? items.slice(0, mostAtFirst) : items)}
      {isLong && !isWhole && (
        <button
          type="button"
          onClick={() => setIsWhole(true)}
          className="flex min-h-11 items-center text-ui-md underline decoration-input underline-offset-5 touch-control transition-opacity duration-120 ease-settle active:opacity-60"
        >
          {items.length - mostAtFirst} more
        </button>
      )}
    </>
  );
}

interface GroupProps {
  title: string;
  children: ReactNode;
}

function Group({ title, children }: GroupProps) {
  return (
    <section aria-label={title}>
      <h2 className="pt-5 pb-0.5 text-ui-sm font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

function useReplies(content: ContentCatalog, isNeeded: boolean): ReplyMeanings {
  const [replies, setReplies] = useState<ReplyMeanings>(noReplies);
  useEffect(() => {
    if (!isNeeded || replies !== noReplies) return;
    let isCurrent = true;
    content.loadReplyMeanings().then(
      (came) => {
        if (isCurrent) setReplies(came);
      },
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [content, isNeeded, replies]);
  return replies;
}

function withPass(title: string | undefined): string {
  return title === undefined ? "With the Thailand Pass" : `${title}, with the Thailand Pass`;
}

const asFound = { list: "found" } as const;
const noReplies: ReplyMeanings = {};
const none: readonly string[] = [];
const mostAtFirst = 8;
