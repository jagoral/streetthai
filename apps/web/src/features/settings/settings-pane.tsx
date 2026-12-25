import { politeWords } from "@streetthai/content";
import { useNavigate, type LinkProps } from "@tanstack/react-router";
import {
  useClickSoundsSetting,
  type ClickSoundsSetting,
} from "../../audio/click-sounds-setting.ts";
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
import { cn } from "../../lib/utils.ts";
import { ListPane, ListRow, listStageRowClassName, useRowSteps } from "../../stage/list-stage.tsx";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { ThemeChoice } from "./theme-choice.tsx";

export type SettingsPage = "account" | "pass" | "polite" | "help";

export interface SettingsPaneProps {
  connection: DbConnection;
  billingApi: BillingApiClient;
  clock: Clock;
  memory: StageMemory;
  clickSoundsSetting: ClickSoundsSetting;
  open: SettingsPage;
  /** Keeps every row still, as while a payment runs. */
  waiting?: boolean;
}

/**
 * The Settings list left of the stage: the account, the Learner's access, the polite word and help, then
 * the theme and the switch for the click sounds.
 */
export function SettingsPane({
  connection,
  billingApi,
  clock,
  memory,
  clickSoundsSetting,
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
        <ThemeChoice
          device="device"
          className="shrink-0 items-start py-2.5 pr-3 pl-3.5 text-ui-md grand:text-ui-lead-lg"
          detailClassName="grand:text-ui-md grand:leading-5"
        />
        <ClickSoundsSwitch setting={clickSoundsSetting} />
      </div>
    </ListPane>
  );
}

interface ClickSoundsSwitchProps {
  setting: ClickSoundsSetting;
}

function ClickSoundsSwitch({ setting }: ClickSoundsSwitchProps) {
  const isOn = useClickSoundsSetting(setting);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onMouseDown={keepFocus}
      onClick={() => setting.set(!isOn)}
      className={cn(listStageRowClassName, "justify-between text-left")}
    >
      Click sounds
      <span
        aria-hidden="true"
        className={cn(
          "flex h-6 w-10 shrink-0 rounded-full p-0.75 transition-colors duration-120 ease-settle forced-colors:outline-1",
          isOn ? "bg-primary" : "bg-secondary",
        )}
      >
        <span
          className={cn(
            "size-4.5 rounded-full transition-[translate,background-color] duration-120 ease-settle forced-colors:bg-[ButtonText]",
            isOn ? "translate-x-4 bg-primary-foreground" : "bg-muted-foreground",
          )}
        />
      </span>
    </button>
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
