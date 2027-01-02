import type { Minutes } from "@streetthai/talk";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, onTestFinished } from "vitest";
import { ClipPlaybackError, type ClipEnd, type PlayOptions } from "../src/audio/audio-player.ts";
import type { DailyTalk } from "../src/features/talk-page/daily-talk.ts";
import {
  TalkPage,
  type LeftHow,
  type TalkPageProps,
} from "../src/features/talk-page/talk-page.tsx";
import { useTalk, type TalkSource } from "../src/features/talk-page/use-talk.ts";
import { lookOf } from "../src/features/today/today-look.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { catalog, daysBefore, TalkPhone } from "./talk-phone.ts";

/** Says each clip in no time, or answers as a phone does on which no clip loads. */
export class QuickVoices extends FakeAudioPlayer {
  /** `never` loads no clip, and `by hand` waits for `finish()`. */
  clips: "at once" | "never" | "by hand" = "at once";

  override async play(url: string, options?: PlayOptions): Promise<ClipEnd> {
    const playing = super.play(url, options);
    if (this.clips === "never") this.fail(new ClipPlaybackError(url));
    if (this.clips === "at once") this.finish();
    return playing;
  }
}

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
        {[shown.gecko, shown.lead, shown.said].map((text) => text && <p key={text}>{text}</p>)}
        <h1 ref={title} tabIndex={-1}>
          {shown.question}
        </h1>
        {shown.note}
        {isSoundMissing && "The sounds of this talk are missing."}
      </div>
      <div data-slot="talk-foot">
        {[shown.large, ...shown.small].map(({ words, minutes, how }) => (
          <button key={words} type="button" onClick={() => talk.begin(minutes, how, onOpen)}>
            {words}
          </button>
        ))}
      </div>
    </main>
  );
}

/** The whole page of the Daily Talk, as a person uses it. */
export class OpenTalk {
  readonly audio = new QuickVoices();
  readonly clock: FakeRideMotion;
  readonly phone: TalkPhone;
  readonly talk: DailyTalk;
  readonly container = document.createElement("div");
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
  }: TalkPageSetup = {}) {
    this.clock = new FakeRideMotion(!hasMotion);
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
      />
    );
    this.root.render(this.shown);
    onTestFinished(() => this.close());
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

  /** The words of the screen, without those that only a screen reader has. */
  words(): string {
    return this.container.querySelector("main")?.innerText.replaceAll(/\s+/g, " ") ?? "";
  }

  buttons(): readonly HTMLButtonElement[] {
    return [...this.container.querySelectorAll<HTMLButtonElement>("main button")].filter(
      (one) => one.closest("[inert]") === null && one.checkVisibility({ visibilityProperty: true }),
    );
  }

  button(name: string | RegExp): HTMLButtonElement | undefined {
    return this.buttons().find((one) =>
      typeof name === "string" ? nameOf(one) === name : name.test(nameOf(one)),
    );
  }

  async press(name: string | RegExp): Promise<void> {
    await this.until(() => this.button(name) !== undefined);
    this.button(name)?.click();
    await this.settle();
  }

  /** Speaks for a time in ms: taps, speaks and taps. */
  async speak(ms = 4000): Promise<void> {
    await this.until(() => this.button(/^Speak/) !== undefined);
    this.button(/^Speak/)?.click();
    await this.until(() => this.button("Done") !== undefined);
    this.pass(ms);
    await this.press("Done");
  }

  /**
   * Lets time pass, with a frame each 50 ms. React starts to count a moment after the page shows what it counts, so it
   * catches up before the first frame and after each one. Throws when nothing counts.
   */
  pass(ms: number): void {
    this.catchUp();
    if (!this.clock.running) throw new Error("nothing counts the time that should pass");
    this.letPass(ms);
  }

  /** Lets every voice end and every wait of the page be over. */
  async settle(): Promise<void> {
    let before: string | undefined;
    for (let same = 0; same < 2;) {
      await turnOfTheBrowser();
      this.letPass(400);
      const now = `${this.audio.started.length} ${this.container.innerHTML.length} ${this.talk.store.read().visit?.at}`;
      same = now === before ? same + 1 : 0;
      before = now;
    }
  }

  async until(isSo: () => boolean): Promise<void> {
    await expectSoon(() => {
      this.letPass(50);
      return isSo();
    });
  }

  private letPass(ms: number): void {
    this.catchUp();
    for (let left = ms; left > 0; left -= 50) {
      this.clock.advance(Math.min(50, left));
      this.catchUp();
    }
  }

  private catchUp(): void {
    flushSync(() => this.root.render(this.shown));
  }
}

async function expectSoon(isSo: () => boolean): Promise<void> {
  await expect.poll(isSo, { interval: 1 }).toBe(true);
}

export function nameOf(button: HTMLElement): string {
  return (button.ariaLabel ?? button.innerText).replaceAll(/\s+/g, " ").trim();
}

function turnOfTheBrowser(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.addEventListener("message", () => resolve(), { once: true });
    port1.start();
    port2.postMessage(undefined);
  });
}
