import { phraseGate, type TopicSummary } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { Chevron } from "../../components/chevron.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { ListPane, ListRow, isPlainClick, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { phraseLink } from "../phrases/phrase-link.ts";
import { topicsList } from "./topic-words.ts";

export interface TopicPaneProps {
  topic: TopicSummary;
  openId: string | undefined;
  access: ListAccess | undefined;
  memory: StageMemory;
  /** Whether the open phrase plays. */
  playing?: boolean;
  /** Plays or stops the open phrase, as a click on its own row does. */
  onReplay?: (() => void) | undefined;
}

/**
 * The phrases of one Topic beside the open one, under the names of their Scenes. A click opens a phrase
 * and plays it. Up and Down open the next one silently and stay in the Topic. Escape and the arrow go
 * back to the Topics.
 */
export function TopicPane({
  topic,
  openId,
  access,
  memory,
  playing = false,
  onReplay,
}: TopicPaneProps) {
  const navigate = useNavigate();
  const phrases = topic.scenes.flatMap((scene) => scene.phrases);
  const locked = phraseGate(topic, access) === "locked";
  const back = { to: "/topics/$id", params: { id: topic.id }, resetScroll: false } as const;
  const goBack = () => {
    memory.backToTopic = topic.id;
  };
  const step = useRowSteps(
    phrases,
    phrases.findIndex(({ id }) => id === openId),
    ({ id }) => void navigate({ ...phraseLink(id, locked), replace: true, resetScroll: false }),
  );
  useEffect(() => {
    memory.lastOpen.set(topicsList, topic.id);
  }, [memory, topic.id]);
  useStageKeys({
    ArrowDown: () => step(1),
    ArrowUp: () => step(-1),
    Escape: () => {
      goBack();
      void navigate(back);
    },
  });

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
          aria-label={`Back to ${topic.title}`}
          aria-keyshortcuts="Escape"
          className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill"
        >
          <Chevron direction="back" className="size-5.5" />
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
          {scene.phrases.map(({ id, meaning }) => (
            <ListRow
              key={id}
              link={phraseLink(id, locked)}
              title={asTitle(meaning)}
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
