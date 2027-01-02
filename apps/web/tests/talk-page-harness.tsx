import type { Minutes } from "@streetthai/talk";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { onTestFinished } from "vitest";
import { actingParts, type PartLoaders } from "../src/features/talk-page/acting-parts.ts";
import type { DailyTalk } from "../src/features/talk-page/daily-talk.ts";
import {
  TalkPage,
  type LeftHow,
  type TalkPageProps,
} from "../src/features/talk-page/talk-page.tsx";
import { useTalk, type TalkSource } from "../src/features/talk-page/use-talk.ts";
import type { TodayButton, TodayShown } from "../src/features/today/today-state.ts";
import { lookOf } from "../src/features/today/today-look.ts";
import { TalkInHand } from "./talk-in-hand.ts";
import { catalog, daysBefore, TalkPhone } from "./talk-phone.ts";

export interface TalkPageSetup {
  phone?: TalkPhone;
  /** The Evening that comes next. */
  evening?: number;
  /** How many days ago the last talk was. */
  daysAway?: number;
  /** What somebody can say from memory. */
  knows?: readonly string[];
  random?: () => number;
  /** The lines that are published, where a test needs others. */
  content?: TalkPageProps["content"];
  hasMotion?: boolean;
  /** What moves in the pictures, where it comes late or not at all. */
  parts?: Partial<PartLoaders>;
}

/** Everything that the first evenings teach. */
export const linesOfFirstWeeks: readonly string[] = [
  "hello",
  "and-you",
  "thank-you",
  "there-yet#1",
  "not-yet-hungry",
  "delicious",
  "not-spicy",
  "eaten-yet",
  "like-it-a-lot",
  "yes-i-like-it",
  "lets-go-eat#1",
  "build-go",
  "to-this-place",
  "stop-here",
  "im-good#2",
  "eaten-already",
];

/** The talk loads its pictures and the things on its table late. A test doesn't wait for that. */
await Promise.all([
  catalog.loadTalkLines(linesOfFirstWeeks),
  catalog.loadLists(),
  import("../src/features/acts/mango-table.tsx"),
  import("../src/features/acts/bag-on-desk.tsx"),
  import("../src/features/acts/bags-at-door.tsx"),
  import("../src/features/acts/place-thing.tsx"),
  import("../src/features/acts/walking-gecko.tsx"),
  import("../src/features/words/moving/evening-words.tsx"),
]);

/** The talk, and before and after it the words and the buttons of *Today*, whose page has tests of its own. */
function StartAndTalk(props: Omit<TalkPageProps, "onLeave">) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSoundMissing, setIsSoundMissing] = useState(false);
  const leave = useCallback((how: LeftHow) => {
    setIsSoundMissing(how.isSoundMissing);
    setIsOpen(false);
  }, []);
  return isOpen ? (
    <TalkPage {...props} onLeave={leave} />
  ) : (
    <Start {...props} isSoundMissing={isSoundMissing} onOpen={() => setIsOpen(true)} />
  );
}

interface StartProps extends TalkSource {
  isSoundMissing: boolean;
  onOpen: () => void;
}

function Start({ isSoundMissing, onOpen, ...source }: StartProps) {
  const talk = useTalk(source);
  const { diary, length } = source.dailyTalk;
  const title = useRef<HTMLHeadingElement>(null);
  const isThere = talk !== undefined;
  useEffect(() => {
    if (isThere) title.current?.focus();
  }, [isThere]);
  if (talk === undefined) return null;
  const { shown } = lookOf(talk, { length: length.read(), entries: diary.read().entries });
  return (
    <main className="bg-background">
      <div data-slot="talk-middle">
        {shown.gain !== undefined && <p>Done for now. {shown.gain.title}</p>}
        {[shown.gecko, shown.lead, shown.said].map((text) => text && <p key={text}>{text}</p>)}
        <h1 ref={title} tabIndex={-1}>
          {shown.question}
        </h1>
        {shown.note}
        {isSoundMissing && "The sounds of this talk are missing."}
      </div>
      <div data-slot="talk-foot">
        {waysToStart(shown).map(({ words, minutes, how }) => (
          <button key={words} type="button" onClick={() => talk.begin(minutes, how, onOpen)}>
            {words}
          </button>
        ))}
      </div>
    </main>
  );
}

/** One button for each length, where *Today* has a choice and a button. */
function waysToStart({ is, asksLength, large, small }: TodayShown): readonly TodayButton[] {
  const isWaiting = is === "big-talk-ready" && !asksLength;
  if (!asksLength && !isWaiting) return [large, ...small];
  return ([1, 3, 6] as const).map((minutes) => ({
    words: minutes === 1 ? "1 minute" : `${minutes} minutes`,
    minutes,
    how: minutes === 6 ? large.how : "evening",
  }));
}

/** The whole page of the Daily Talk, as a person uses it. */
export class OpenTalk extends TalkInHand {
  readonly phone: TalkPhone;
  readonly talk: DailyTalk;
  /** What the line memory got, as "hello passed". */
  readonly results: string[] = [];
  private readonly root = createRoot(this.container);
  private readonly shown: ReactNode;

  constructor({
    phone = new TalkPhone(),
    evening = 1,
    daysAway = 1,
    knows = linesOfFirstWeeks,
    random = () => 0.5,
    content = catalog,
    hasMotion = false,
    parts,
  }: TalkPageSetup = {}) {
    super(hasMotion);
    this.phone = phone;
    if (phone.open().talksDone.nextEvening() < evening) {
      phone.finished(evening - 1);
      phone.knows(knows);
      phone.held(evening);
      phone.hadTalk(daysBefore(phone.day, daysAway), evening - 1);
    }
    const talk = phone.open();
    this.talk = {
      ...talk,
      lineMemory: {
        read: talk.lineMemory.read,
        record: (line, result, day) => {
          this.results.push(`${line} ${result}`);
          talk.lineMemory.record(line, result, day);
        },
      },
    };
    document.body.append(this.container);
    this.shown = (
      <StartAndTalk
        dailyTalk={this.talk}
        content={content}
        audio={this.audio}
        clock={this.clock}
        voice={phone.voice}
        saved={[]}
        country={undefined}
        random={random}
        parts={parts === undefined ? actingParts : { ...actingParts, ...parts }}
      />
    );
    this.root.render(this.shown);
    onTestFinished(() => this.close());
  }

  protected step(): unknown {
    return this.talk.store.read().visit?.at;
  }

  /** The app is closed. What is stored stays. */
  close(): void {
    this.root.unmount();
    this.container.remove();
  }

  async start(minutes: Minutes): Promise<void> {
    await this.until(() => this.buttons().length > 2);
    await this.press(minutes === 1 ? /1 minute$/ : new RegExp(`${minutes} minutes$`));
  }

  protected render(): void {
    this.root.render(this.shown);
  }
}
