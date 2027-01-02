import { Link, useNavigate, useRouteContext, type LinkProps } from "@tanstack/react-router";
import { Fragment } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { useWayBack, type WayBack } from "../../lib/came-from.tsx";
import { wayBackMark } from "../../lib/early-back.tsx";
import { cn } from "../../lib/utils.ts";
import { ListPane, ListRow, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { where } from "../three-places/where.ts";

/** One row of the list beside an open page. */
export interface PaneLine {
  readonly id: string;
  readonly title: string;
  /** A quiet second line. */
  readonly detail?: string | undefined;
}

export interface PaneGroup {
  readonly title: string;
  readonly rows: readonly PaneLine[];
}

export interface LinesPaneProps {
  /** Where the way back leads when no page of the three places led here. */
  back: WayBack;
  /** What the page behind `back` calls its scrolled place, when it is none of the three places. */
  scrolled?: string | undefined;
  groups: readonly PaneGroup[];
  openId: string;
  linkOf: (id: string) => LinkProps;
  /** Whether the open one plays. */
  isPlaying: boolean;
  /** Plays or stops the open one, as a click on its own row does. */
  onReplay: () => void;
}

/**
 * The list beside an open line or dish on a laptop. A click on another row opens it and plays it; the arrow keys open the
 * next one silently. Escape goes back, and "/" to the search.
 */
export function LinesPane({
  back,
  scrolled,
  groups,
  openId,
  linkOf,
  isPlaying,
  onReplay,
}: LinesPaneProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const navigate = useNavigate();
  const { name, link } = useWayBack(back);
  const rows = groups.flatMap((group) => group.rows);
  const keepPlace = () => {
    if (scrolled !== undefined) stage.backTo = scrolled;
  };
  const inPane = (id: string) => ({ ...linkOf(id), state: true, replace: true }) as const;
  const step = useRowSteps(
    rows,
    rows.findIndex(({ id }) => id === openId),
    ({ id }) => void navigate({ ...inPane(id), resetScroll: false }),
  );
  useStageKeys({
    ArrowDown: () => step(1),
    ArrowUp: () => step(-1),
    Escape: () => {
      keepPlace();
      void navigate(link);
    },
    "/": () => void navigate({ to: where.phrases, state: { opensSearch: true } }),
  });
  return (
    <ListPane
      title={name}
      smallTitle
      back={
        <Link
          {...link}
          {...wayBackMark}
          onClick={keepPlace}
          aria-label={`Back to ${name}`}
          aria-keyshortcuts="Escape"
          className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill"
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      hint={<KeyHint>Esc</KeyHint>}
      openId={openId}
      memory={stage}
    >
      {groups.map((group, index) => (
        <Fragment key={group.title}>
          <h2
            className={cn(
              "shrink-0 px-3.5 pb-1 text-ui-sm text-muted-foreground grand:text-ui-md",
              index > 0 && "pt-4",
            )}
          >
            {group.title}
          </h2>
          {group.rows.map(({ id, title, detail }) => (
            <ListRow
              key={id}
              link={inPane(id)}
              title={title}
              detail={detail}
              open={id === openId}
              playsThai
              playing={id === openId && isPlaying}
              onOpen={(event) => {
                if (id !== openId) return stage.playNext(id);
                event.preventDefault();
                onReplay();
              }}
            />
          ))}
        </Fragment>
      ))}
    </ListPane>
  );
}
