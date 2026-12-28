import { Dialog } from "@base-ui/react/dialog";
import type { TopicSummary } from "@streetthai/content";
import { Link, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { Tick } from "../../components/tick.tsx";
import {
  BottomSheet,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetTitle,
} from "../../components/ui/bottom-sheet.tsx";
import { DesktopWindow } from "../../components/ui/desktop-window.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { accessSections } from "./access-sections.ts";
import type { ChooseTopicProps } from "./choose-topic.tsx";
import { chosenNote, startOf, waitsAt } from "./chosen-topic.ts";
import { nextOnHome } from "./next-phrase.ts";
import { progressIn } from "./opened-phrases.ts";
import { learnNext, usePlaces } from "./places.ts";
import { TopicPicture } from "./topic-picture.tsx";
import { countWords, phrasesIn, topicsList } from "./topic-words.ts";

export interface ChooseTopicWindowProps extends ChooseTopicProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * The list for the one question what to learn next: nothing in it but the Topics, and one press chooses. Learn then shows
 * the changed plan. A Topic with a lock leads to the Thailand Pass, and one that is finished to its page, where it can
 * be repeated.
 */
export function ChooseTopicWindow({
  topics,
  places,
  access,
  dayPart,
  memory,
  open,
  onOpenChange,
}: ChooseTopicWindowProps) {
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const known = usePlaces(places);
  const here = nextOnHome(topics, known, access?.hasPaidAccess === true);
  const current = here?.isRepeat === false ? here.topic : undefined;
  const waits = waitsAt(here);
  const kept = waits && `If you choose another one, ${waits}`;

  function choose(topic: TopicSummary) {
    onOpenChange(false);
    const start = startOf(topic, known);
    if (topic === current || start === undefined) return;
    const chosen = chosenNote(topic, here, dayPart);
    learnNext(places, start.phrase);
    memory.lastOpen.set(topicsList, topic.id);
    void router.navigate({ to: "/", state: { chosen }, replace: true });
  }

  const list = (
    <div className="px-2">
      {accessSections(topics, access).map(({ heading, isPaid, items }) => (
        <section key={heading ?? "all"} aria-label={heading ?? "Topics"} className="pb-3">
          {isPaid && (
            <h3 className="px-4 pt-1 pb-1 text-ui-sm font-medium text-muted-foreground">
              {heading}
            </h3>
          )}
          <ul className="@container">
            {items.map((topic) => (
              <li key={topic.id}>
                <TopicChoice
                  topic={topic}
                  isCurrent={topic === current}
                  isPaid={isPaid}
                  isLocked={isPaid && access !== undefined}
                  progress={progressIn(topic, known)}
                  onChoose={() => choose(topic)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );

  return isDesktop ? (
    <DesktopWindow open={open} onOpenChange={onOpenChange} className="pb-3">
      <Head
        title={<Dialog.Title className="text-ui-xl">{question}</Dialog.Title>}
        close={
          <Dialog.Close aria-label="Close" className={cn(iconButtonClassName, "hover:bg-muted")}>
            <CloseIcon className="size-5.5" />
          </Dialog.Close>
        }
      >
        {kept !== undefined && (
          <Dialog.Description className="text-ui-md text-muted-foreground">
            {kept}
          </Dialog.Description>
        )}
      </Head>
      {list}
    </DesktopWindow>
  ) : (
    <BottomSheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetContent>
        <Head
          title={<BottomSheetTitle className="text-ui-xl">{question}</BottomSheetTitle>}
          close={<BottomSheetClose />}
        >
          {kept !== undefined && (
            <BottomSheetDescription className="text-ui-md">{kept}</BottomSheetDescription>
          )}
        </Head>
        {list}
      </BottomSheetContent>
    </BottomSheet>
  );
}

interface HeadProps {
  title: ReactNode;
  close: ReactNode;
  children: ReactNode;
}

/** The question over the list. It stays while the list scrolls. */
function Head({ title, close, children }: HeadProps) {
  return (
    <div className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-3 bg-popover pt-1 pr-3 pb-3 pl-6 lg:pt-5">
      <div className="min-w-0 flex-1 pt-1 text-balance">
        {title}
        {children}
      </div>
      {close}
    </div>
  );
}

interface TopicChoiceProps {
  topic: TopicSummary;
  isCurrent: boolean;
  isPaid: boolean;
  isLocked: boolean;
  progress: ReturnType<typeof progressIn>;
  onChoose: () => void;
}

function TopicChoice({
  topic,
  isCurrent,
  isPaid,
  isLocked,
  progress: { done, isFinished },
  onChoose,
}: TopicChoiceProps) {
  const count = done > 0 && !isFinished ? `${done} of ${phrasesIn(topic)}` : countWords(topic);
  const words = (
    <>
      <TopicPicture
        topic={topic.id}
        drawing="small"
        className="size-12 rounded-[0.875rem] @max-[16rem]:hidden"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("text-ui-lead", isPaid ? "text-muted-foreground" : "font-medium")}>
          {topic.title}
        </span>
        {isCurrent && (
          <span className="text-ui-sm text-muted-foreground">You are learning this now</span>
        )}
      </span>
      <span className="shrink-0 text-ui-sm text-muted-foreground tabular-nums">
        {isFinished ? "Finished" : count}
      </span>
      {isFinished && <Tick className="size-4.5 shrink-0 text-muted-foreground" />}
      {isLocked && (
        <>
          <LockIcon className="size-4.5 shrink-0 text-muted-foreground" />
          <span className="sr-only">locked</span>
        </>
      )}
    </>
  );
  if (isPaid)
    return (
      <Link to="/plans" search={{ topic: topic.id }} className={choiceClassName}>
        {words}
      </Link>
    );
  if (isFinished)
    return (
      <Link to="/topics/$id" params={{ id: topic.id }} className={choiceClassName}>
        {words}
      </Link>
    );
  return (
    <button
      type="button"
      aria-current={isCurrent ? "true" : undefined}
      onClick={onChoose}
      className={cn(choiceClassName, isCurrent && "bg-tab-pill")}
    >
      {words}
    </button>
  );
}

const question = "What do you want to learn next?";
const choiceClassName =
  "flex min-h-16 w-full items-center gap-3.5 rounded-3xl py-1.5 pr-4 pl-3 text-left wrap-anywhere touch-control transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill";
