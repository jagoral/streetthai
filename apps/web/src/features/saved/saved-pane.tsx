import { phraseGate } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import { useLayoutEffect, useRef } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { asTitle } from "../../lib/as-title.ts";
import {
  ListPane,
  ListRow,
  isPlainClick,
  takesFocus,
  useRowSteps,
} from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { passHeading } from "../phrases/pass-heading.ts";
import { PhrasesPane, phraseLink, type PhrasesPaneProps } from "../phrases/phrases-pane.tsx";
import { nothingSavedHelp, nothingSavedTitle, savedNotice, savedTitle } from "./saved-words.ts";
import type { SavedRow } from "./saved-rows.ts";
import type { SavedHere } from "./use-saved.tsx";

export interface PhraseListPaneProps extends PhrasesPaneProps {
  /** Leave it out where nothing can be saved. */
  saved: SavedHere | undefined;
}

/** The list beside an open phrase on a desktop: Saved when it was opened from there, else Phrases. */
export function PhraseListPane({ saved, ...pane }: PhraseListPaneProps) {
  if (saved?.list === "saved") return <SavedPane saved={saved} {...pane} />;
  return <PhrasesPane savedCount={saved?.rows?.length} {...pane} />;
}

interface SavedPaneProps extends PhrasesPaneProps {
  saved: SavedHere;
}

/**
 * Saved on a desktop. The open phrase stays on the stage, also when it is not saved or was just removed.
 * Then Tab stops at the row in its old place, or at the first one.
 * Up and Down go through locked phrases too. Escape and the arrow go back to Phrases.
 */
function SavedPane({
  saved: { rows, walk },
  items,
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
  const opened = items.find(({ id }) => id === openId);
  const backLink =
    opened === undefined
      ? ({ to: "/phrases" } as const)
      : phraseLink(opened.id, phraseGate(opened, access) === "locked");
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
          Escape: () => {
            memory.leftSaved = "key";
            void navigate({ ...backLink, resetScroll: false });
          },
        },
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
          {...backLink}
          resetScroll={false}
          ref={back}
          activeOptions={{ exact: true }}
          aria-label="Back to Phrases"
          aria-keyshortcuts="Escape"
          aria-disabled={waiting}
          onClick={(event) => {
            if (waiting) event.preventDefault();
            else if (isPlainClick(event)) memory.leftSaved = event.detail === 0 ? "key" : "click";
          }}
          className="flex size-11 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      hint={<KeyHint>Esc</KeyHint>}
      notice={
        hasRows && (
          <p className="text-ui-sm text-muted-foreground grand:text-ui-md">{savedNotice}</p>
        )
      }
      openId={rows === undefined ? undefined : openId}
      memory={memory}
      scroller={scroller}
    >
      {rows?.length === 0 && (
        <p className="px-3.5 text-ui-md text-muted-foreground">
          <span className="font-medium text-foreground">{nothingSavedTitle}</span>{" "}
          {nothingSavedHelp}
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
            detail={locked ? passHeading : undefined}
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
