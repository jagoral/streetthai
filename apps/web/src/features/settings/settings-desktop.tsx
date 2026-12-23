import { useHydrated } from "@tanstack/react-router";
import { Suspense, type ReactNode } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { ErrorFallback } from "../../components/error-fallback.tsx";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import { ListPane, ListStage } from "../../stage/list-stage.tsx";
import { StageFrame, headingTop } from "../../stage/stage-frame.tsx";
import { createStageMemory, type StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { SettingsPane, type SettingsPage } from "./settings-pane.tsx";

/** What every Settings page needs for the list beside it. */
export interface SettingsListProps {
  connection: DbConnection;
  billingApi: BillingApiClient;
  clock: Clock;
  memory: StageMemory;
}

export interface SettingsDesktopProps extends SettingsListProps {
  open: SettingsPage;
  /** What plays the page, at the bottom of the stage. */
  foot?: ReactNode;
  children: ReactNode;
}

/** Settings on a desktop: the list, and one of its pages on the stage. */
export function SettingsDesktop({ open, foot, children, ...list }: SettingsDesktopProps) {
  const hydrated = useHydrated();
  const window = useStageWindow();
  const emptyList = (
    <ListPane title="Settings" openId={undefined} memory={nothingRemembered}>
      {null}
    </ListPane>
  );
  return (
    <ListStage
      list={
        hydrated ? (
          <ErrorFallback fallback={emptyList}>
            <Suspense fallback={emptyList}>
              <SettingsPane open={open} {...list} />
            </Suspense>
          </ErrorFallback>
        ) : (
          emptyList
        )
      }
    >
      <StageFrame {...(foot === undefined ? { className: "pb-9" } : { foot })}>
        <div style={{ height: `${headingTop(window) / 16}rem` }} className="shrink-0" />
        {hydrated && <Suspense fallback={null}>{children}</Suspense>}
      </StageFrame>
    </ListStage>
  );
}

const nothingRemembered = createStageMemory();
