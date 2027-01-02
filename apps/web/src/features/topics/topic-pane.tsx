import { phraseGate, type TopicSummary } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { Chevron } from "../../components/chevron.tsx";
import { learnName } from "../../components/learn-name.ts";
import { asTitle } from "../../lib/as-title.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";
import { useIsFromLearn } from "../../lib/from-learn.ts";
import { useCameFrom, wayTo } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import {
  ListPane,
  ListRow,
  isPlainClick,
  takesEnterOnOpenRow,
  useRowSteps,
} from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { stagePlace } from "../../stage/stage-scroll.ts";
import { OpenedTitle } from "../phrases/opened-title.tsx";
import { warningOf } from "../phrases/phrase-warnings.ts";
import { phraseLink } from "../phrases/phrase-link.ts";
import {
  originSearch,
  wayToFound,
  type FoundIn,
  type SetBehind,
  type SimpleBehind,
} from "../saved/list-search.ts";
import { wordsOf } from "../words/set-words.ts";
import { doneIds } from "./opened-phrases.ts";
import type { Places } from "./places.ts";
import { buildUpKey, buildUpLink, buildUpName, phrasesOf, topicsList } from "./topic-words.ts";

export interface TopicPaneProps {
  topic: TopicSummary;
  /** The id of the open phrase, or the `buildUpKey` of the open Build-up. */
  openId: string | undefined;
  access: ListAccess | undefined;
  /** Where the Learner is. A phrase that is done has a tick. */
  places: Places;
  memory: StageMemory;
  /** Hears which row is open, so that the way back to the Topic leads there. */
  focusReturn: FocusReturn;
  /** Whether the open phrase or Build-up plays. */
  playing?: boolean;
  /** Plays or stops what is open, as a click on its own row does. */
  onReplay?: (() => void) | undefined;
  /** Hears that Enter goes on from the open phrase. */
  onGoOn?: (() => void) | undefined;
  /** The Word Set whose last row opened the phrase. Back leads there, until another phrase opens. */
  set?: (SetBehind & { readonly title: string }) | undefined;
  /** Where "Find a word" led to the phrase. Back leads there, until another phrase opens. */
  foundIn?: FoundIn | undefined;
  /** The simple phrase that led to its Fuller Version. Back leads there, until another phrase opens. */
  simple?: SimpleBehind | undefined;
}

/**
 * The phrases of one Topic beside the open one, under the names of their Scenes. A Build-up stands over the
 * Scene that it ends in. A click opens a phrase
 * and plays it. Up and Down open the next one silently and stay in the Topic. Enter on the row of the open
 * phrase goes on as Down does. Escape and the arrow go
 * back to the Topic, or to the Word Set or the simple phrase that opened the phrase. In the Topic the focus
 * is on what opened the phrase, or on the row of the phrase that the Learner has moved on to.
 */
export function TopicPane({
  topic,
  openId,
  access,
  places,
  memory,
  focusReturn,
  playing = false,
  onReplay,
  onGoOn,
  set,
  foundIn,
  simple,
}: TopicPaneProps) {
  const navigate = useNavigate();
  const locked = phraseGate(topic, access) === "locked";
  const opened = doneIds(places);
  const rows = topic.scenes.flatMap(({ buildUps, phrases }) => [
    ...buildUps.map((buildUp) => ({
      key: buildUpKey(buildUp),
      link: buildUpLink(buildUp, locked),
    })),
    ...phrases.map(({ id }) => ({ key: id, link: phraseLink(id, locked) })),
  ]);
  const leadsToTopic = set === undefined && simple === undefined && foundIn === undefined;
  const isFromLearn = useIsFromLearn() && leadsToTopic;
  const place = useCameFrom();
  const toPlace = place && wayTo(place);
  const back = toPlace?.link ?? (isFromLearn ? toLearn : wayBack({ topic, set, simple, foundIn }));
  const placeBehind = foundIn === undefined ? (set ?? topic).title : wayToFound(foundIn).name;
  const behindOne = simple === undefined ? placeBehind : asTitle(simple.meaning);
  const isFound = foundIn !== undefined && !isFromLearn;
  const nameBehind = isFromLearn ? learnName : behindOne;
  const behind = toPlace?.name ?? (isFound ? "your search" : nameBehind);
  const shown = toPlace?.name ?? (isFound ? "Your search" : isFromLearn && learnName);
  const goBack = () => {
    if (isFromLearn || toPlace !== undefined) return;
    if (simple !== undefined) {
      memory.returnsTo = { id: simple.id, step: undefined };
      return;
    }
    if (foundIn !== undefined) return;
    if (set !== undefined) {
      memory.backTo = wordsOf(set.id);
      return;
    }
    const list = phrasesOf(topic.id);
    memory.backTo = list;
    if (openId !== undefined && focusReturn.follow(list, openId)) {
      memory.scrolled.delete(stagePlace(list));
    }
  };
  useEffect(() => {
    if (leadsToTopic && openId !== undefined) focusReturn.follow(phrasesOf(topic.id), openId);
  }, [focusReturn, leadsToTopic, openId, topic.id]);
  const step = useRowSteps(
    rows,
    rows.findIndex(({ key }) => key === openId),
    ({ link }) => void navigate({ ...link, replace: true, resetScroll: false }),
  );
  useEffect(() => {
    if (foundIn === undefined) memory.lastOpen.set(topicsList, topic.id);
  }, [foundIn, memory, topic.id]);
  const isPhrase = topic.scenes.some(({ phrases }) => phrases.some(({ id }) => id === openId));
  useStageKeys(
    {
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      Enter: isPhrase
        ? () => {
            onGoOn?.();
            step(1);
          }
        : undefined,
      Escape: () => {
        goBack();
        void navigate(back);
      },
    },
    takesEnterOnOpenRow,
  );

  return (
    <ListPane
      title={topic.title}
      smallTitle
      back={
        <Link
          {...back}
          onClick={(event) => {
            if (isPlainClick(event)) goBack();
          }}
          activeOptions={{ exact: true }}
          aria-label={`Back to ${behind}`}
          aria-keyshortcuts="Escape"
          className={cn(
            "flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-full transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill",
            shown !== false && "pr-4 pl-2.75 text-ui-lead font-medium",
          )}
        >
          <Chevron direction="back" className="size-5.5" />
          {shown}
        </Link>
      }
      hint={<KeyHint>Esc</KeyHint>}
      openId={openId}
      memory={memory}
    >
      {topic.scenes.map((scene, index) => (
        <Fragment key={scene.id}>
          <h2
            className={cn(
              "shrink-0 px-3.5 pb-1 text-ui-sm text-muted-foreground grand:text-ui-md",
              index > 0 && "pt-4",
            )}
          >
            {scene.title}
          </h2>
          {scene.buildUps.map((buildUp) => {
            const key = buildUpKey(buildUp);
            return (
              <div key={key} className="flex shrink-0 flex-col pb-1">
                <ListRow
                  link={buildUpLink(buildUp, locked)}
                  title={buildUpName(buildUp)}
                  open={key === openId}
                  locked={locked}
                  playing={key === openId && playing}
                  onOpen={(event) => {
                    if (key !== openId || onReplay === undefined) return;
                    event.preventDefault();
                    onReplay();
                  }}
                />
              </div>
            );
          })}
          {scene.phrases.map(({ id, meaning }) => (
            <ListRow
              key={id}
              link={phraseLink(id, locked)}
              title={asTitle(meaning)}
              detail={warningOf({ id })}
              marked={
                locked || !opened.has(id)
                  ? undefined
                  : {
                      title: <OpenedTitle meaning={meaning} isOpened />,
                      words: id === openId ? undefined : "done before",
                    }
              }
              open={id === openId}
              locked={locked}
              playsThai={!locked}
              playing={id === openId && playing}
              onOpen={(event) => {
                if (id === openId && onReplay !== undefined) {
                  event.preventDefault();
                  onReplay();
                  return;
                }
                if (!locked) memory.playNext(id);
              }}
            />
          ))}
        </Fragment>
      ))}
    </ListPane>
  );
}

const toLearn = { to: "/" } as const;

function wayBack({
  topic,
  set,
  simple,
  foundIn,
}: Pick<TopicPaneProps, "topic" | "set" | "simple" | "foundIn">) {
  if (simple !== undefined) {
    const { id, search } = simple;
    return { to: "/phrases/$id", params: { id }, search, resetScroll: false } as const;
  }
  if (foundIn !== undefined) return wayToFound(foundIn).link;
  return set === undefined
    ? ({ to: "/topics/$id", params: { id: topic.id }, resetScroll: false } as const)
    : ({
        to: "/phrases/words/$id",
        params: { id: set.id },
        search: originSearch(set.from),
        resetScroll: false,
      } as const);
}
