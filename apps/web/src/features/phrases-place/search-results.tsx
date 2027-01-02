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
import { AnswerRow, LockedLineRow } from "../lines/line-row.tsx";
import { useRowLines } from "../lines/use-row-lines.ts";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { soundsTitle } from "../sounds/sounds-link.tsx";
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
  type FoundAnswer,
  type FoundInPlace,
} from "./find-in-place.ts";
import { LineList } from "./line-list.tsx";
import { LinkRow } from "./link-row.tsx";
import { phrasesName, yourLines } from "./phrases-words.ts";
import { PlaceRow } from "./place-row.tsx";
import { practicesOf } from "./practices.ts";
import { LettersSign, RowPicture, RowSetPicture } from "./row-pictures.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface SearchResultsProps {
  found: FoundInPlace;
  text: string;
  place: PhrasesPlace;
}

/** Joins what the library has for `text` with the own lines, the answers and the practice. */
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
          <LineList ids={found.yours} place={place} from={phrasesName} />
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
                lockedNote={lockedNote}
              />
            )}
          </Shortened>
        </Group>
      )}
      <FoundDishes library={library} />
      {found.answers.length > 0 && (
        <Group title="Answers you may hear">
          <Shortened items={found.answers}>{(shown) => <Answers answers={shown} />}</Shortened>
        </Group>
      )}
      {found.practices.length + found.buildUps.length > 0 && (
        <Group title="Listen and practise">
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
                way={{ to: "/topics/$id", params: { id: topic.id } }}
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

export interface SearchStatusProps extends Omit<SearchResultsProps, "found"> {
  /** `undefined` while the Learner looks for nothing. */
  found: FoundInPlace | undefined;
}

/** Says what was found. It stands there all the time, because a new line is often not read. */
export function SearchStatus({ found, text, place }: SearchStatusProps) {
  if (found === undefined || !hasNothing(found)) {
    return (
      <p role="status" className="sr-only">
        {found && countFoundInPlace(found)}
      </p>
    );
  }
  const typed = text.trim();
  const isFood = namesFood(text);
  const suggestion = suggestionFor(typed);
  return (
    <>
      <div role="status" className="pt-7">
        <p className="text-ui-xl text-balance">Nothing found for “{typed}”</p>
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
      </div>
      {!isFood && suggestion !== undefined && (
        <ul>
          <PlaceRow shown={phrasePlace(suggestion.place)} place={place} from={phrasesName} />
        </ul>
      )}
    </>
  );
}

interface FoundDishesProps {
  library: Found;
}

function FoundDishes({ library }: FoundDishesProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const { allDishes, dishes, leadsToFood, taste } = library;
  const [first] = allDishes;
  if (dishes.length === 0 && !leadsToFood && taste === undefined) return null;
  return (
    <Group title="Dishes">
      <NotEverything className="pb-1.5" />
      <ul>
        {taste !== undefined && (
          <LinkRow
            name="taste"
            from={phrasesName}
            way={{ to: "/food" }}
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
            way={{ to: "/food" }}
            picture={<RowDish slug={first.slug} />}
            title="All dishes"
            detail={`${allDishes.length} dishes`}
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
            way={{ to: "/food/$slug", params: { slug } }}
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

interface AnswersProps {
  answers: readonly FoundAnswer[];
}

function Answers({ answers }: AnswersProps) {
  const { clock, content, stage } = useRouteContext({ from: "__root__" });
  const voice: Voice = stage.replyVoice ?? DEFAULT_REPLY_VOICE;
  const { cardOf } = usePhraseCards(
    content,
    [...new Set(answers.map((one) => one.phraseId))],
    clock,
  );
  return (
    <ul>
      {answers.map(({ id, phraseId, meaning }) => {
        const place = Number(id.slice(id.indexOf("#") + 1)) - 1;
        const heard = cardOf(phraseId)?.replyVariants[place]?.lines[voice];
        return <AnswerRow key={id} line={{ id, meaning, heard }} />;
      })}
    </ul>
  );
}

interface ShortenedProps<Item> {
  items: readonly Item[];
  children: (shown: readonly Item[]) => ReactNode;
}

/** A group with its first rows, and a button for the others. */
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

/** The English of the replies, which loads with the first search. Without it no answer is found. */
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

/** "Street food and drinks, with the Thailand Pass" */
function withPass(title: string | undefined): string {
  return title === undefined ? "With the Thailand Pass" : `${title}, with the Thailand Pass`;
}

const noReplies: ReplyMeanings = {};
const none: readonly string[] = [];
const mostAtFirst = 8;
