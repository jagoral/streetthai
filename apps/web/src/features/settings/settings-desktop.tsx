import { useHydrated } from "@tanstack/react-router";
import { Suspense, type ReactNode } from "react";
import type { ClickSoundsSetting } from "../../audio/click-sounds-setting.ts";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { ErrorFallback } from "../../components/error-fallback.tsx";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import { ListPane, ListStage } from "../../stage/list-stage.tsx";
import { StageFrame } from "../../stage/stage-frame.tsx";
import { createStageMemory, type StageMemory } from "../../stage/stage-memory.ts";
import { SettingsPane, type SettingsPage } from "./settings-pane.tsx";

/** What every Settings page needs for the list beside it. */
export interface SettingsListProps {
  connection: DbConnection;
  billingApi: BillingApiClient;
  clock: Clock;
  memory: StageMemory;
  clickSoundsSetting: ClickSoundsSetting;
}

export interface SettingsDesktopProps extends SettingsListProps {
  open: SettingsPage;
  /** Shows the page before the app runs, for one that reads nothing from storage. */
  isStatic?: boolean;
  /** What plays the page, at the bottom of the stage. */
  foot?: ReactNode;
  children: ReactNode;
}

/** Settings on a desktop: the list, and one of its pages on the stage. */
export function SettingsDesktop({
  open,
  isStatic = false,
  foot,
  children,
  ...list
}: SettingsDesktopProps) {
  const hydrated = useHydrated();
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
        {(hydrated || isStatic) && <Suspense fallback={null}>{children}</Suspense>}
      </StageFrame>
    </ListStage>
  );
}

const nothingRemembered = createStageMemory();
