import { phraseGate } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import { useLayoutEffect, useRef } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { Chevron } from "../../components/chevron.tsx";
import { asTitle } from "../../lib/as-title.ts";
import {
  ListPane,
  ListRow,
  isPlainClick,
  takesFocus,
  takesEnterOnOpenRow,
  useRowSteps,
} from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { warningOf } from "../phrases/phrase-warnings.ts";
import { passHeading } from "../phrases/pass-heading.ts";
import { phraseLink } from "../phrases/phrase-link.ts";
import {
  nothingSavedHelpOnStage,
  nothingSavedTitle,
  savedNotice,
  savedTitle,
} from "./saved-words.ts";
import type { SavedRow } from "./saved-rows.ts";
import type { SavedHere } from "./use-saved.tsx";

export interface SavedPaneProps {
  saved: Pick<SavedHere, "rows" | "walk" | "isInAccount">;
  /** `undefined` when no phrase is open. Then the stage says that nothing is saved, and the list does not. */
  openId: string | undefined;
  /** The Learner's access, or `undefined` while the app does not know it: then no row has a lock. */
  access: ListAccess | undefined;
  memory: StageMemory;
  /** Whether the open phrase plays. */
  playing?: boolean;
  /** Plays or stops the open phrase, as a click on its own row does. */
  onReplay?: (() => void) | undefined;
  /** Keeps every row still, as while a payment runs. */
  waiting?: boolean;
}

/**
 * Saved on a desktop. The open phrase stays on the stage, also when it is not saved or was just removed.
 * Then Tab stops at the row in its old place, or at the first one.
 * Up and Down go through locked phrases too. Enter on the open row goes on as Down does.
 * Escape and the arrow go back to Phrases.
 */
export function SavedPane({
  saved: { rows, walk, isInAccount = false },
  openId,
  access,
  memory,
  playing = false,
  onReplay,
  waiting = false,
}: SavedPaneProps) {
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLAnchorElement>(null);
  const isLocked = (item: SavedRow) => phraseGate(item, access) === "locked";
  const linkTo = (item: SavedRow) => phraseLink(item.id, isLocked(item), "saved");
  const at = walk.findIndex(({ id }) => id === openId);
  const step = useRowSteps(
    walk,
    at,
    (item) => void navigate({ ...linkTo(item), replace: true, resetScroll: false }),
  );
  useStageKeys(
    waiting
      ? {}
      : {
          ArrowDown: () => step(1),
          ArrowUp: () => step(-1),
          Enter: () => step(1),
          Escape: () => {
            memory.leftList = { name: "saved", by: "key" };
            void navigate({ to: "/phrases", resetScroll: false });
          },
        },
    takesEnterOnOpenRow,
  );

  const hasOpenRow = rows?.some(({ id }) => id === openId) === true;
  const tabStop = hasOpenRow ? openId : (walk[at + 1] ?? walk[at - 1])?.id;
  const hasRows = rows !== undefined && rows.length > 0;
  useLayoutEffect(() => {
    const { current: list } = scroller;
    list?.querySelector("[data-open]")?.scrollIntoView({ block: "nearest" });
    if (list === null || !takesFocus(document.activeElement, list)) return;
    const row = list.querySelector<HTMLElement>('a[tabindex="0"]');
    (row ?? back.current)?.focus({ preventScroll: true });
  }, [hasOpenRow, hasRows]);

  return (
    <ListPane
      title={savedTitle}
      back={
        <Link
          to="/phrases"
          resetScroll={false}
          ref={back}
          activeOptions={{ exact: true }}
          aria-label="Back to Phrases"
          aria-keyshortcuts="Escape"
          aria-disabled={waiting}
          onClick={(event) => {
            if (waiting) event.preventDefault();
            else if (isPlainClick(event))
              memory.leftList = { name: "saved", by: event.detail === 0 ? "key" : "click" };
          }}
          className="flex size-11 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      hint={<KeyHint>Esc</KeyHint>}
      notice={
        hasRows && (
          <p className="text-ui-sm text-muted-foreground grand:text-ui-md">
            {isInAccount ? savedNotice.inAccount : savedNotice.onDevice}
          </p>
        )
      }
      openId={rows === undefined ? undefined : openId}
      memory={memory}
      scroller={scroller}
    >
      {rows?.length === 0 && openId !== undefined && (
        <p className="px-3.5 text-ui-md text-muted-foreground">
          <span className="font-medium text-foreground">{nothingSavedTitle}</span>{" "}
          {nothingSavedHelpOnStage}
        </p>
      )}
      {rows?.map((item) => {
        const open = item.id === openId;
        const locked = isLocked(item);
        return (
          <ListRow
            key={item.id}
            link={linkTo(item)}
            title={asTitle(item.meaning)}
            detail={locked ? passHeading : warningOf(item)}
            open={open}
            tabStop={item.id === tabStop}
            locked={locked}
            playsThai={!locked && !waiting}
            playing={open && playing}
            onOpen={(event) => {
              if (waiting || (open && onReplay !== undefined)) {
                event.preventDefault();
                if (!waiting) onReplay?.();
                return;
              }
              if (!locked) memory.playNext(item.id);
            }}
          />
        );
      })}
    </ListPane>
  );
}
