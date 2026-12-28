import type { DayPart } from "../old-lines/offer.ts";
import type { TopicSummary } from "@streetthai/content";
import { useNavigate } from "@tanstack/react-router";
import { useState, type ComponentType } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import type { ChooseTopicWindowProps } from "./choose-topic-window.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { PlaceStore } from "./places.ts";

export interface ChooseTopicProps {
  topics: readonly TopicSummary[];
  places: PlaceStore;
  /** The last access this device knew, or `undefined` when it knows nothing: then no Topic has a lock. */
  access: ListAccess | undefined;
  /** Where the Learner is in the program of today, which says when the chosen Topic comes. */
  dayPart: DayPart;
  /** Phrases opens the chosen Topic next. */
  memory: Pick<StageMemory, "lastOpen">;
}

/**
 * The way on Learn to another Topic. The list that it opens is not in the code that Learn starts with. Where it does not
 * load, as after the signal is lost, the button leads to Phrases, which has the same Topics.
 */
export function ChooseTopic(props: ChooseTopicProps) {
  const navigate = useNavigate();
  const [Window, setWindow] = useState<ComponentType<ChooseTopicWindowProps>>();
  const [open, setOpen] = useState(false);
  async function openWindow(): Promise<void> {
    try {
      const Loaded = await loadTopicWindow();
      setWindow(() => Loaded);
      setOpen(true);
    } catch {
      await navigate({ to: "/phrases" });
    }
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onPointerEnter={loadEarly}
        onFocus={loadEarly}
        onClick={() => void openWindow()}
        className="ml-auto flex min-h-11 items-center rounded-3xl bg-card px-4 text-center text-ui-md font-medium text-card-foreground touch-control transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill"
      >
        Choose a Topic
      </button>
      {Window !== undefined && <Window {...props} open={open} onOpenChange={setOpen} />}
    </>
  );
}

async function loadTopicWindow(): Promise<ComponentType<ChooseTopicWindowProps>> {
  return (await import("./choose-topic-window.tsx")).ChooseTopicWindow;
}

function loadEarly(): void {
  loadTopicWindow().catch(() => undefined);
}
