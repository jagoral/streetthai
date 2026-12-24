import { politeWords } from "@streetthai/content";
import { useNavigate, type LinkProps } from "@tanstack/react-router";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  accessDates,
  formatCalendarDate,
  remainingCalendarDays,
  useLearnerSession,
  useOfflineEntitlement,
  type EntitlementView,
} from "../../billing/use-entitlement.ts";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { ListPane, ListRow, useRowSteps } from "../../stage/list-stage.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";

export type SettingsPage = "account" | "pass" | "polite" | "help";

export interface SettingsPaneProps {
  connection: DbConnection;
  billingApi: BillingApiClient;
  clock: Clock;
  memory: StageMemory;
  open: SettingsPage;
  /** Keeps every row still, as while a payment runs. */
  waiting?: boolean;
}

/** The Settings list left of the stage: the account, the Learner's access, the polite word and help. */
export function SettingsPane({
  connection,
  billingApi,
  clock,
  memory,
  open,
  waiting = false,
}: SettingsPaneProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const access = useOfflineEntitlement(db, clock);
  const voice = useLearnerVoice(connection);
  const navigate = useNavigate();
  const rows: readonly SettingsRow[] = [
    {
      page: "account",
      link: { to: session === null ? "/settings" : "/settings/account" },
      title: session?.email ?? "Sign in",
      detail: session === null ? "Your progress is only on this device" : "Signed in with email",
    },
    { page: "pass", ...accessRow(access, clock.now()) },
    {
      page: "polite",
      link: { to: "/settings/polite" },
      title: "Polite word",
      detail: politeWords[voice].syllable.soundSpelling,
    },
    { page: "help", link: { to: "/settings/help" }, title: "Help and legal" },
  ];
  const step = useRowSteps(
    rows,
    rows.findIndex(({ page }) => page === open),
    ({ link }) => void navigate({ ...link, replace: true }),
  );
  useStageKeys(waiting ? {} : { ArrowDown: () => step(1), ArrowUp: () => step(-1) });

  return (
    <ListPane title="Settings" openId={open} memory={memory}>
      <div className="flex flex-col gap-1">
        {rows.map(({ page, link, title, detail }) => (
          <ListRow
            key={page}
            link={link}
            title={title}
            detail={detail}
            open={page === open}
            oneLine
            onOpen={(event) => {
              if (waiting) event.preventDefault();
            }}
          />
        ))}
      </div>
    </ListPane>
  );
}

interface SettingsRow {
  readonly page: SettingsPage;
  readonly link: LinkProps;
  readonly title: string;
  readonly detail?: string;
}

function accessRow(access: EntitlementView, now: Date): Omit<SettingsRow, "page"> {
  const { activeUntil, endedAt } = accessDates(access);
  if (activeUntil !== null) {
    const until = formatCalendarDate(activeUntil);
    if (access.status === "subscription") {
      return { link: { to: "/plans" }, title: "Subscription", detail: `Active until ${until}` };
    }
    const daysLeft = remainingCalendarDays(activeUntil, now);
    return {
      link: { to: "/settings/pass" },
      title: "Thailand Pass",
      detail: `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left - until ${until}`,
    };
  }
  return endedAt === null
    ? { link: { to: "/plans" }, title: "Free", detail: "See the Thailand Pass" }
    : {
        link: { to: "/plans" },
        title: "Thailand Pass",
        detail: `Ended on ${formatCalendarDate(endedAt)}`,
      };
}
