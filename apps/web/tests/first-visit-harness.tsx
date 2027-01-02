import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import type { Voice } from "@streetthai/content";
import { useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { onTestFinished } from "vitest";
import { createConversationStore } from "../src/features/conversation/conversation-store.ts";
import { knownBefore } from "../src/features/first-visit/known-before.ts";
import { SoupsPage } from "../src/features/first-visit/soups-page.tsx";
import { idsOfVisit, visitLines } from "../src/features/first-visit/visit-lines.ts";
import { VisitPage, type VisitStart } from "../src/features/first-visit/visit-page.tsx";
import type { FirstVisit } from "../src/features/first-visit/visit-run.ts";
import type { DailyTalk } from "../src/features/talk-page/daily-talk.ts";
import type { TalkTexts } from "../src/features/talk-page/talk-world.ts";
import { where } from "../src/features/three-places/where.ts";
import { TalkInHand } from "./talk-in-hand.ts";
import { catalog, TalkPhone } from "./talk-phone.ts";

const lines = visitLines(await catalog.loadTalkLines(idsOfVisit));
const texts = await textsOfFirstEvening();

export interface FirstVisitSetup {
  phone?: TalkPhone;
  /** They learned here before, and these lines or phrases. */
  learned?: readonly string[] | undefined;
  polite?: Voice;
}

interface StartProps {
  visit: OpenVisit;
  learned: ReadonlySet<string> | undefined;
  first: Voice | undefined;
}

/** The two bowls and the visit behind them, as the route has them. The route has tests of its own. */
function Start({ visit, learned, first }: StartProps) {
  const { talk, audio, clock, phone } = visit;
  const [isOpen, setIsOpen] = useState(false);
  const [polite, setPolite] = useState(first);
  const [isSoundOff, setIsSoundOff] = useState(false);
  const start = useRef<VisitStart>(null);
  const learner = useMemo(
    () => ({ ...phone.learner(talk), voice: polite ?? "female" }),
    [phone, polite, talk],
  );
  const [before] = useState(() => ({
    ...knownBefore({
      taught: learned ?? new Set(),
      memory: talk.lineMemory.read(),
      conversation: createConversationStore(phone.openStorage),
    }),
    hasLearned: learned !== undefined,
  }));
  return (
    <>
      {!isOpen && (
        <SoupsPage
          isSoundOff={isSoundOff}
          onChoose={(soup) => start.current?.choose(soup)}
          onSound={() => start.current?.openSound()}
        />
      )}
      <VisitPage
        dailyTalk={talk}
        texts={texts}
        learner={learner}
        lines={lines}
        audio={audio}
        clock={clock}
        polite={polite}
        choosePolite={(voice) => {
          visit.chosen.push(voice);
          setPolite(voice);
        }}
        hasSignal={phone.hasSignal}
        before={before}
        onStart={() => (visit.hasStarted = true)}
        onOpenChange={setIsOpen}
        onSoundOffChange={setIsSoundOff}
        onLeave={() => (visit.hasLeft = true)}
        start={start}
      />
    </>
  );
}

/** The first visit, as a person uses it. */
export class OpenVisit extends TalkInHand {
  readonly phone: TalkPhone;
  readonly talk: DailyTalk;
  /** What the line memory got, as "hello unsure". */
  readonly results: string[] = [];
  /** The polite words that were chosen, in their order. */
  readonly chosen: Voice[] = [];
  hasStarted = false;
  hasLeft = false;
  readonly router;
  private readonly root = createRoot(this.container);

  constructor({ phone = new TalkPhone(), learned, polite }: FirstVisitSetup = {}) {
    super();
    this.phone = phone;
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
    const known = learned && new Set(learned);
    const rootRoute = createRootRoute();
    const start = createRoute({
      getParentRoute: () => rootRoute,
      path: where.start,
      component: () => <Start visit={this} learned={known} first={polite} />,
    });
    this.router = createRouter({
      routeTree: rootRoute.addChildren([start]),
      history: createMemoryHistory({ initialEntries: [where.start] }),
    });
    document.body.append(this.container);
    this.render();
    onTestFinished(() => this.close());
  }

  /** Where the visit is now, as it is stored. */
  get visit(): FirstVisit | undefined {
    return this.talk.firstVisit.read();
  }

  /** The app is closed. What is stored stays. */
  close(): void {
    this.root.unmount();
    this.container.remove();
  }

  /** Back of the phone. */
  async back(): Promise<void> {
    this.router.history.back();
    await this.settle();
  }

  async isAt(step: FirstVisit["step"]): Promise<void> {
    await this.until(() => this.visit?.step === step);
    await this.settle();
  }

  protected render(): void {
    this.root.render(<RouterProvider router={this.router} />);
  }

  protected step(): unknown {
    return this.visit?.step;
  }
}

async function textsOfFirstEvening(): Promise<TalkTexts> {
  const phone = new TalkPhone();
  return phone.textsOf(phone.open());
}
