import type { TopicSummary, Voice, WordSetSummary } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import { useId, useState } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { textPressClassName } from "../../components/action-class.ts";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { openerIn, type FocusReturn } from "../../lib/focus-return.ts";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { AnswersRow } from "../answer-drill/answers-row.tsx";
import { PricesRow } from "../price-drill/prices-row.tsx";
import { SavedLink } from "../saved/saved-link.tsx";
import type { FoundWordsSource } from "../words/found-words.tsx";
import { useFinder } from "../words/use-finder.ts";
import { SetRow } from "../words/set-row.tsx";
import { WordField, putKeyboardAway } from "../words/word-field.tsx";
import { isPaidSet, manySets } from "../words/word-sections.ts";
import { WordsLink } from "../words/words-link.tsx";
import { passNotice } from "./pass-notice.ts";
import { accessSections } from "./access-sections.ts";
import { isBegun, metIds, progressIn, rowWords } from "./opened-phrases.ts";
import type { Places } from "./places.ts";
import { TopicPicture } from "./topic-picture.tsx";
import { TopicRowLine } from "./topic-row-line.tsx";
import { countWords, phrasesIn } from "./topic-words.ts";

export interface TopicsTabProps {
  topics: readonly TopicSummary[];
  voice: Voice;
  /** The last access this device knew, or `undefined` when it knows nothing: then no Topic has a lock. */
  access: ListAccess | undefined;
  places: Places;
  focusReturn: FocusReturn;
  /** How many phrases are saved. The row that opens Saved shows from the first one on. */
  savedCount?: number | undefined;
  /** The Word Sets. The row that opens their list shows from the first one on. */
  sets?: readonly WordSetSummary[];
  /** What the field over the list needs. Without it there is no field. */
  source?: FoundWordsSource | undefined;
  /** Whether there are prices to listen to. */
  hasPrices?: boolean;
  /** Whether there are answers to listen to. */
  hasAnswers?: boolean;
}

/**
 * The Phrases tab on a phone: every Topic, the free ones first, each with the strokes of the line it is
 * best known by and with how much of it was opened. Topics that need the Thailand Pass stand under their
 * own heading with a lock, and open too. With paid access all of them stand in one list. After a Pass
 * ended, a line under the title says when. A field finds a Topic, a phrase, a word or a dish, and its results stand in
 * the place of the list. No Thai script on the list (ch.07 §1C).
 */
export function TopicsTab({
  topics,
  voice,
  access,
  places,
  focusReturn,
  savedCount = 0,
  sets = [],
  hasPrices = false,
  hasAnswers = false,
  source,
}: TopicsTabProps) {
  const notice = passNotice(access);
  const [text, setText] = useState(() => source?.memory.findText.phrases ?? "");
  const canFind = source !== undefined && sets.length >= manySets;
  const loaded = useFinder(canFind ? source.content : undefined);
  const hasField = canFind && loaded !== "failed";
  const finder = hasField ? loaded : undefined;
  const found = hasField ? finder?.find(text) : undefined;
  return (
    <AppShell
      title="Phrases"
      gutter="close"
      note={topics.some(({ hasPreviewAudio }) => hasPreviewAudio) ? "AI voice" : undefined}
    >
      <DeviceMarks />
      <div data-settled={useHydrated()} className={cn("contents", hiddenForAccess)}>
        {hasField && (
          <div className="pt-1 pb-3">
            <WordField
              text={text}
              onChange={(next) => {
                source.memory.findText.phrases = next;
                setText(next);
              }}
              onEnter={(field) => field.blur()}
            />
            {finder && <finder.FoundStatus found={found} text={text} />}
          </div>
        )}
        {finder !== undefined &&
        found !== undefined &&
        !finder.isNothing(found) &&
        source !== undefined ? (
          <div className="-mx-4 -mt-3" onClick={putKeyboardAway}>
            <finder.FoundWords found={found} text={text} list="phrases" source={source}>
              <ul className="@container flex flex-col px-1">
                {found.sets.map((set) => (
                  <SetRow
                    key={set.id}
                    set={set}
                    isPaid={isPaidSet(set, access)}
                    isLocked={isPaidSet(set, access) && access !== undefined}
                    list="phrases"
                    focusReturn={focusReturn}
                  />
                ))}
              </ul>
            </finder.FoundWords>
          </div>
        ) : (
          <>
            {notice !== null && (
              <div className="flex min-h-11 flex-wrap items-center gap-x-3 pb-3 text-ui-sm">
                <p
                  className={cn(
                    "flex min-w-0 flex-1 basis-[14em] items-start gap-2.5",
                    notice.isWarning && "text-ui-md font-medium",
                  )}
                >
                  {notice.isWarning && <WarningIcon className="size-6 shrink-0" />}
                  <span className="min-w-0 flex-1">{notice.text}</span>
                </p>
                <Link
                  to={notice.to}
                  ref={(element) => focusReturn.returnFocus("pass-notice", element)}
                  onClick={() => focusReturn.opened("pass-notice")}
                  className={cn(
                    textPressClassName,
                    "touch-control flex min-h-11 min-w-11 items-center justify-end font-medium underline underline-offset-4",
                  )}
                >
                  {notice.action}
                </Link>
              </div>
            )}
            {(savedCount > 0 || sets.length > 0 || hasPrices || hasAnswers) && (
              <ul className="@container -mx-3">
                {savedCount > 0 && (
                  <li>
                    <SavedLink count={savedCount} />
                  </li>
                )}
                {sets.length > 0 && (
                  <li>
                    <WordsLink sets={sets} access={access} focusReturn={focusReturn} />
                  </li>
                )}
                {hasPrices && (
                  <li>
                    <PricesRow access={access} list="topics" focusReturn={focusReturn} />
                  </li>
                )}
                {hasAnswers && (
                  <li>
                    <AnswersRow
                      access={access}
                      met={metIds(places).size}
                      list="topics"
                      focusReturn={focusReturn}
                    />
                  </li>
                )}
              </ul>
            )}
            {topics.length === 0 && <BodyText>No phrases yet.</BodyText>}
            {accessSections(topics, access).map(({ heading, items: rows, isPaid }) => (
              <ListSection key={heading ?? "all"} heading={heading} hasGaps={!isPaid}>
                {rows.map((topic) =>
                  isPaid ? (
                    <PaidRow
                      key={topic.id}
                      topic={topic}
                      locked={access !== undefined}
                      focusReturn={focusReturn}
                    />
                  ) : (
                    <OpenRow
                      key={topic.id}
                      topic={topic}
                      voice={voice}
                      places={places}
                      focusReturn={focusReturn}
                    />
                  ),
                )}
              </ListSection>
            ))}
          </>
        )}
      </div>
    </AppShell>
  );
}

export interface ListSectionProps {
  heading: string | undefined;
  /** Whether there is a little space between its rows. */
  hasGaps: boolean;
  children: React.ReactNode;
}

export function ListSection({ heading, hasGaps, children }: ListSectionProps) {
  const headingId = useId();
  if (heading === undefined)
    return <ul className="@container -mx-3 flex flex-col gap-1 pt-1">{children}</ul>;
  return (
    <section aria-labelledby={headingId} className="-mx-3 pt-4.5">
      <h2 id={headingId} className="px-3 pb-1 text-ui-sm font-medium text-muted-foreground">
        {heading}
      </h2>
      <ul className={cn("@container flex flex-col", hasGaps && "gap-1")}>{children}</ul>
    </section>
  );
}

interface TopicRowProps {
  topic: TopicSummary;
  focusReturn: FocusReturn;
}

interface OpenRowProps extends TopicRowProps {
  voice: Voice;
  places: Places;
}

function OpenRow({ topic, voice, places, focusReturn }: OpenRowProps) {
  const progress = progressIn(topic, places);
  return (
    <li data-slot="topic-row">
      <Link
        {...linkTo(topic, focusReturn)}
        aria-label={`${topic.title}, ${rowWords(topic, progress)}`}
        className="flex min-h-19 items-center rounded-3xl py-2.5 pl-3 transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-tab-pill active:duration-0"
      >
        <TopicPicture topic={topic.id} drawing="small" className={rowPicture} />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-[1.125rem] leading-6.5 font-medium tracking-[-0.01em]">
            {topic.title}
          </span>
          <TopicRowLine
            topic={topic}
            voice={voice}
            progress={progress}
            tune={`topics/${topic.id}`}
          />
        </span>
        {!isBegun(progress) && <Count topic={topic} />}
        <span className="-my-2 flex size-11 shrink-0 items-center justify-center text-muted-foreground">
          <Chevron direction="forward" className="size-5.5" />
        </span>
      </Link>
    </li>
  );
}

interface PaidRowProps extends TopicRowProps {
  /** Whether the app knows that the Learner has no paid access. */
  locked: boolean;
}

/** A Topic that needs the Thailand Pass. Without a lock it is as tall as with one. */
function PaidRow({ topic, locked, focusReturn }: PaidRowProps) {
  return (
    <li data-slot={locked ? "locked-topic-row" : "unknown-topic-row"}>
      <Link
        {...linkTo(topic, focusReturn)}
        aria-label={`${topic.title}, ${countWords(topic)}${locked ? ", locked" : ""}`}
        className="flex min-h-18 items-center rounded-3xl py-2 pl-3 text-ui-lead text-muted-foreground transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-tab-pill active:duration-0"
      >
        <TopicPicture topic={topic.id} drawing="small" className={rowPicture} />
        <span className="min-w-0 flex-1">{topic.title}</span>
        <Count topic={topic} />
        <span className="-my-2 flex size-11 shrink-0 items-center justify-center">
          {locked && <LockIcon className="size-4.5" />}
        </span>
      </Link>
    </li>
  );
}

function Count({ topic }: Pick<TopicRowProps, "topic">) {
  return (
    <span className="mr-1 min-w-6 shrink-0 pl-2 text-right text-ui-md leading-6 font-normal text-muted-foreground tabular-nums">
      {phrasesIn(topic)}
    </span>
  );
}

/** Every row opens its Topic, a locked one too, and takes the focus back afterwards. */
function linkTo({ id }: TopicSummary, focusReturn: FocusReturn) {
  const opener = openerIn("topics", id);
  return {
    to: "/topics/$id",
    params: { id },
    ref: (element: HTMLAnchorElement | null) => focusReturn.returnFocus(opener, element),
    onClick: () => focusReturn.opened(opener),
  } as const;
}

const rowPicture = "mr-3.5 size-[56px] rounded-[16px] @max-[16rem]:hidden";
