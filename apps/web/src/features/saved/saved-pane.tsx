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
import {
  PhrasesPane,
  passHeading,
  phraseLink,
  type PhrasesPaneProps,
} from "../phrases/phrases-pane.tsx";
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
  const step = useRowSteps(
    walk,
    walk.findIndex(({ id }) => id === openId),
    (item) => void navigate({ ...linkTo(item), replace: true }),
  );
  const leave = () => {
    memory.leftSaved = true;
  };
  useStageKeys(
    waiting
      ? {}
      : {
          ArrowDown: () => step(1),
          ArrowUp: () => step(-1),
          Escape: () => {
            leave();
            void navigate(backLink);
          },
        },
  );

  const hasOpenRow = rows?.some(({ id }) => id === openId) === true;
  useLayoutEffect(() => {
    if (hasOpenRow || document.activeElement !== document.body) return;
    const { current: list } = scroller;
    if (list === null || !takesFocus(document.activeElement, list)) return;
    list.querySelector<HTMLElement>('a[tabindex="0"]')?.focus({ preventScroll: true });
  }, [hasOpenRow]);

  useLayoutEffect(() => {
    const { current: list } = scroller;
    if (list === null || !takesFocus(document.activeElement, list)) return;
    const row = list.querySelector<HTMLElement>('a[tabindex="0"]');
    (row ?? back.current)?.focus({ preventScroll: true });
  }, []);

  return (
    <ListPane
      title={savedTitle}
      back={
        <Link
          {...backLink}
          ref={back}
          activeOptions={{ exact: true }}
          aria-label="Back to Phrases"
          aria-keyshortcuts="Escape"
          aria-disabled={waiting}
          onClick={(event) => {
            if (waiting) event.preventDefault();
            else if (isPlainClick(event)) leave();
          }}
          className="flex size-11 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      hint={<KeyHint>Esc</KeyHint>}
      notice={
        rows !== undefined &&
        rows.length > 0 && (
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
      {rows?.map((item, index) => {
        const open = item.id === openId;
        const locked = isLocked(item);
        return (
          <ListRow
            key={item.id}
            link={linkTo(item)}
            title={asTitle(item.meaning)}
            detail={locked ? passHeading : undefined}
            open={open}
            tabStop={open || (index === 0 && !hasOpenRow)}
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
