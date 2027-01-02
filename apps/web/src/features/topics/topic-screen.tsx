import type { DayPart } from "../old-lines/offer.ts";
import {
  phraseGate,
  type PhraseGate,
  type PhraseSummary,
  type TopicSummary,
  type Voice,
  type WordSetSummary,
} from "@streetthai/content";
import { Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useId, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForPlace } from "../../components/device-marks.tsx";
import { learnName } from "../../components/learn-name.ts";
import { ScreenFrame, stayingHeaderClassName } from "../../components/screen-frame.tsx";
import { Tick } from "../../components/tick.tsx";
import { useListStart } from "../../lib/list-start.ts";
import { cn } from "../../lib/utils.ts";
import { useWayBack } from "../../lib/came-from.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { openerIn, type FocusReturn, useOpener } from "../../lib/focus-return.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { conversationTopic, helloTopic, stallTopic } from "@streetthai/content";
import { ConversationAgainRow, ConversationRow } from "../conversation/conversation-row.tsx";
import { StallRow } from "../stall/stall-row.tsx";
import { BuildUpRow } from "../build-up/build-up-row.tsx";
import { PhraseRow, PlainRow, lockedLabel, type RowCard } from "../phrases/phrase-row.tsx";
import { PricesRow } from "../price-drill/prices-row.tsx";
import { SetRow } from "../words/set-row.tsx";
import { wordsTitle } from "../words/set-words.ts";
import { isPaidSet } from "../words/word-sections.ts";
import { BestLine, useBestLine, type BestLineSource } from "./best-line.tsx";
import { CultureNotes } from "./culture-notes.tsx";
import { emergencyNote, emergencyTitle } from "./emergency.ts";
import { FinishedNote } from "./finished-note.tsx";
import type { StrokeLook } from "./line-strokes.tsx";
import { doneIds, progressIn } from "./opened-phrases.ts";
import type { Places } from "./places.ts";
import { RepeatLink, quietLinkClassName } from "./repeat-link.tsx";
import { pressAct, topicAct, type TopicAct } from "./topic-act.ts";
import { linkOf, quietActClassName } from "./topic-act-link.ts";
import { NotOpenedLine } from "./not-opened-line.tsx";
import { TopicActWords } from "./topic-act-words.tsx";
import { TopicPicture } from "./topic-picture.tsx";
import { TopicSize } from "./topic-size.tsx";
import { buildUpKey, phrasesOf, seePass } from "./topic-words.ts";

export interface TopicScreenProps {
  topic: TopicSummary;
  /** All Topics. A finished one leads on into the next. */
  topics: readonly TopicSummary[];
  /** The Word Sets of the Topic. */
  sets?: readonly WordSetSummary[];
  /** The free phrases that call for help, at the top of the Topic about it. */
  emergency?: readonly PhraseSummary[];
  /** Whether the Topic leads to Listen to prices. */
  hasPrices?: boolean;
  /** The card of a phrase, once it is loaded. */
  cardOf: (id: string) => RowCard | undefined;
  /** Whether more cards may come soon, and how to ask for the missing ones again. */
  cards: BestLineSource["cards"];
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  places: Places;
  audio: AudioPlayer;
  voice: Voice;
  motion?: RideMotion | undefined;
  focusReturn: FocusReturn;
  /** Keeps which row played or was opened last, for the way back. */
  memory: Pick<StageMemory, "lastOpen">;
  /** Where the Learner is in the program of today, which says when this Topic comes. */
  dayPart?: DayPart;
  /** Hears that Learn goes on with the Topic, from this phrase. */
  onStart: (phrase: PhraseSummary) => void;
  /** Hears that the Learner goes back to Phrases, by the way at the top or with Escape. */
  onBack?: () => void;
}

/**
 * A Topic on a phone, a pushed screen: the line it is best known by, its story, its culture notes and its
 * Scenes, whose phrases play in place. The Topic about help has the free phrases for an emergency first. The way back to Phrases stays at the top, and Escape takes it too.
 * Its button makes Learn go on with this Topic. In a locked Topic everything can be read and nothing plays; its rows and its
 * button lead to the Thailand Pass. While the app does not know the Learner's access, a paid Topic shows its
 * text alone.
 */
export function TopicScreen({
  topic,
  topics,
  sets = [],
  emergency = [],
  hasPrices = false,
  cardOf,
  cards,
  access,
  places,
  audio,
  voice,
  motion,
  focusReturn,
  memory,
  dayPart,
  onStart,
  onBack,
}: TopicScreenProps) {
  const navigate = useNavigate();
  const back = useWayBack(toPhrases);
  const gate = phraseGate(topic, access);
  const first = topic.scenes[0]?.phrases[0]?.id;
  const list = phrasesOf(topic.id);
  const act = topicAct({ topic, topics, gate, access, places, dayPart });
  const isFinished = act?.isFinished === true;
  const opened = doneIds(places);
  const listStart = useListStart<HTMLParagraphElement>(list);
  const [lastPlayed, setLastPlayed] = useState(memory.lastOpen.get(list));
  const activeId =
    lastPlayed ?? (gate !== "open" ? emergency[0]?.id : isFinished ? undefined : first);
  const playIn = (id: string) => {
    memory.lastOpen.set(list, id);
    setLastPlayed(id);
  };
  const best = useBestLine({
    audio,
    line: gate === "open" ? cardOf(topic.bestKnown.id)?.lines[voice] : undefined,
    cards,
    motion,
  });

  useStageKeys({
    Escape: () => {
      onBack?.();
      void navigate(back.link);
    },
  });

  const row = (phrase: PhraseSummary) => {
    if (gate === "locked") {
      return <LockedRow key={phrase.id} topic={topic} phrase={phrase} focusReturn={focusReturn} />;
    }
    if (gate === "unknown") return <TextRow key={phrase.id} phrase={phrase} />;
    return openRow(phrase);
  };
  const openRow = (phrase: PhraseSummary) => {
    const card = cardOf(phrase.id);
    return card === undefined ? (
      <PlainRow key={phrase.id} phrase={phrase} isOpened={opened.has(phrase.id)} />
    ) : (
      <PhraseRow
        key={phrase.id}
        card={card}
        voice={voice}
        audio={audio}
        motion={motion}
        active={phrase.id === activeId}
        isOpened={opened.has(phrase.id)}
        onPlay={playIn}
        opener={openerIn(list, phrase.id)}
        focusReturn={focusReturn}
      />
    );
  };

  return (
    <ScreenFrame
      slot="topic"
      headerClassName={cn(stayingHeaderClassName, "px-3")}
      header={
        <Link
          {...back.link}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label={`Back to ${back.name}`}
          aria-keyshortcuts="Escape"
          className="flex min-h-11 items-center gap-1 rounded-full pr-4 pl-2.75 text-ui-lead font-medium touch-control transition-[scale,background-color] duration-120 ease-settle active:scale-96 active:bg-muted motion-reduce:active:scale-100"
        >
          <Chevron direction="back" className="size-5.5 shrink-0" />
          {back.name}
        </Link>
      }
      footerClassName="pointer-events-none bg-linear-to-b from-transparent to-background to-30% px-2 pt-11 pb-[max(24px,env(safe-area-inset-bottom,0px))]"
      footer={
        <div className="flex min-h-16 *:pointer-events-auto">
          <TopicButton
            topic={topic}
            gate={gate}
            act={act}
            focusReturn={focusReturn}
            onStart={onStart}
          />
        </div>
      }
    >
      <DeviceMarks />
      <div className={cn("flex flex-1 flex-col px-6 pt-2", isFinished && lastRowShowsMessage)}>
        <BestLine
          topic={topic}
          voice={voice}
          look={screenStrokes}
          best={gate === "open" ? best : undefined}
          locked={gate !== "open"}
          className="gap-3.5"
          wordsClassName="text-ui-sm"
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-6.5">
          <TopicPicture topic={topic.id} drawing="large" className="size-[112px] rounded-[28px]" />
          <div className="min-w-[min(100%,11rem)] flex-1">
            <h1 tabIndex={-1} className="text-ui-xl font-medium text-balance outline-none">
              {topic.title}
            </h1>
            <p className="flex flex-wrap items-center gap-x-3.5 pt-1 text-ui-sm text-muted-foreground">
              <TopicSize topic={topic} gate={gate} progress={progressIn(topic, places)} />
            </p>
          </div>
        </div>
        <div className="empty:hidden pt-1.5 -mb-2">
          <NotOpenedLine
            notOpened={act?.notOpened ?? []}
            onOpen={(id) => focusReturn.opened(openerIn(list, id))}
          />
        </div>
        {emergency.length > 0 && (
          <Section
            title={emergencyTitle}
            rowGap
            first={
              gate !== "open" && (
                <p className="px-3 text-ui-sm text-muted-foreground">{emergencyNote}</p>
              )
            }
          >
            {emergency.map(openRow)}
          </Section>
        )}
        <p ref={listStart} className={cn("text-ui-lead", emergency.length > 0 ? "pt-7" : "pt-3.5")}>
          {topic.story}
        </p>
        <CultureNotes notes={topic.cultureNotes} className="-mx-4 pt-5" />
        {topic.id === helloTopic && (
          <ConversationAgainRow name={openerIn(phrasesOf(topic.id), "conversation")} />
        )}
        {topic.id === conversationTopic && (
          <ConversationRow
            name={openerIn(phrasesOf(topic.id), "conversation")}
            cardOf={cardOf}
            voice={voice}
          />
        )}
        {topic.id === stallTopic && (
          <StallRow name={openerIn(phrasesOf(topic.id), "stall")} met={opened} />
        )}
        {sets.length > 0 && (
          <Section title={wordsTitle} rowGap={false}>
            {sets.map((set) => (
              <SetRow
                key={set.id}
                set={set}
                isPaid={isPaidSet(set, access)}
                isLocked={phraseGate(set, access) === "locked"}
                list={list}
                from="topic"
                focusReturn={focusReturn}
              />
            ))}
          </Section>
        )}
        {hasPrices && (
          <div className="@container -mx-3 pt-4">
            <PricesRow
              access={access}
              list={list}
              search={{ topic: topic.id }}
              focusReturn={focusReturn}
            />
          </div>
        )}
        {topic.scenes.map((scene) => (
          <Section
            key={scene.id}
            title={scene.title}
            rowGap={gate === "open"}
            first={
              scene.buildUps.length > 0 && (
                <ul aria-label="Build a sentence" className="-mx-1 flex flex-col gap-2 pt-2 pb-1">
                  {scene.buildUps.map((buildUp) => (
                    <BuildUpRow
                      key={buildUp.id}
                      buildUp={buildUp}
                      gate={gate}
                      opener={openerIn(list, buildUpKey(buildUp))}
                      focusReturn={focusReturn}
                    />
                  ))}
                </ul>
              )
            }
          >
            {scene.phrases.map(row)}
          </Section>
        ))}
        {act?.isFinished === true && (
          <div data-slot="topic-finished" className="flex items-start gap-2 pt-6 pb-3.5">
            <Tick className="-ml-1 size-6 shrink-0" />
            <div className="min-w-0 flex-1">
              {act.isAllFinished ? (
                <FinishedNote
                  topics={topics}
                  hasPaidAccess={access?.hasPaidAccess}
                  wayToTopics={{ from: list, focusReturn }}
                  title="p"
                  titleClassName="text-ui-lead font-medium"
                  textClassName="pt-1 text-ui-md"
                />
              ) : (
                <>
                  <p className="text-ui-lead font-medium text-pretty">
                    You have finished “{topic.title}”
                  </p>
                  <p className="pt-1 text-ui-md text-muted-foreground">
                    You can repeat it, and it stays finished.
                  </p>
                </>
              )}
              <div className="flex flex-wrap gap-x-6 pt-1">
                {act.repeat && (
                  <RepeatLink repeat={act.repeat} list={list} focusReturn={focusReturn} />
                )}
                {act.isAllFinished && (
                  <Link to="/" className={quietLinkClassName}>
                    Go to {learnName}
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </ScreenFrame>
  );
}

interface TopicButtonProps extends LockedTopicProps {
  gate: PhraseGate;
  act: TopicAct | undefined;
  onStart: (phrase: PhraseSummary) => void;
}

/** The one button of a Topic: the way to Learn, or to the Thailand Pass. */
function TopicButton({ topic, gate, act, focusReturn, onStart }: TopicButtonProps) {
  const opener = useOpener(
    focusReturn,
    openerIn(phrasesOf(topic.id), gate === "locked" ? "pass" : "start"),
    act?.leadsTo === "phrase" ? openerIn(phrasesOf(topic.id), act.phrase.id) : undefined,
  );
  const hydrated = useHydrated();
  if (act !== undefined) {
    return (
      <Link
        {...linkOf(act)}
        ref={opener.ref}
        onClick={(event) => {
          opener.onClick(event);
          pressAct(act, onStart);
        }}
        aria-label={act.name}
        data-settled={hydrated}
        className={cn(actClassName, quietActClassName, hiddenForPlace)}
      >
        <TopicActWords act={act} />
      </Link>
    );
  }
  if (gate !== "locked") return null;
  return (
    <Link
      to="/plans"
      search={{ topic: topic.id }}
      {...opener}
      className={cn(actClassName, "bg-primary text-primary-foreground")}
    >
      {seePass}
    </Link>
  );
}

const actClassName =
  "screen-act flex flex-1 items-center justify-center rounded-full px-5 py-2 text-center text-ui-lead-lg font-medium transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100";

interface SectionProps {
  title: string;
  rowGap: boolean;
  /** What stands between the heading and the rows. */
  first?: ReactNode;
  children: ReactNode;
}

function Section({ title, rowGap, first, children }: SectionProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="-mx-3 pt-7">
      <h2
        id={headingId}
        className="px-3 text-[1.25rem] leading-7 font-medium tracking-[-0.01em] wrap-anywhere"
      >
        {title}
      </h2>
      {first}
      <ul
        className={rowGap ? "@container flex flex-col gap-1 pt-1" : "@container flex flex-col pt-1"}
      >
        {children}
      </ul>
    </section>
  );
}

interface LockedTopicProps {
  topic: TopicSummary;
  focusReturn: FocusReturn;
}

interface LockedRowProps extends LockedTopicProps {
  phrase: PhraseSummary;
}

function LockedRow({ topic, phrase: { id, meaning }, focusReturn }: LockedRowProps) {
  const opener = openerIn(phrasesOf(topic.id), id);
  return (
    <li data-slot="locked-row">
      <Link
        to="/plans"
        search={{ topic: topic.id }}
        ref={(element) => focusReturn.returnFocus(opener, element)}
        onClick={() => focusReturn.opened(opener)}
        aria-label={lockedLabel(meaning)}
        className="flex min-h-11 items-center rounded-2xl px-3 py-2 text-ui-lead text-muted-foreground transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-tab-pill"
      >
        {asTitle(meaning)}
      </Link>
    </li>
  );
}

interface TextRowProps {
  phrase: PhraseSummary;
}

function TextRow({ phrase }: TextRowProps) {
  return (
    <li data-slot="text-row" className="topic-text-row">
      {asTitle(phrase.meaning)}
    </li>
  );
}

const toPhrases = { name: "Phrases", link: { to: "/phrases", resetScroll: false } } as const;

/** The way back from the last phrase brings the message under it into sight too. */
const lastRowShowsMessage = "[&>section:last-of-type_li:last-child_a]:scroll-mb-80";

const screenStrokes: StrokeLook = { gap: 27, line: 13 };
