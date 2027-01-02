import { helpTitle } from "./help-title.ts";
import { politeWords } from "@streetthai/content";
import { notSet } from "./polite-word-sheet.tsx";
import { useNavigate, type LinkProps } from "@tanstack/react-router";
import type { ClickSoundsSetting } from "../../audio/click-sounds-setting.ts";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { useLearnerSession, useOfflineEntitlement } from "../../billing/use-entitlement.ts";
import { SwitchTrack } from "../../components/switch-track.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { cn } from "../../lib/utils.ts";
import { ToThePlaces } from "../../components/to-the-places.tsx";
import { ListPane, ListRow, listStageRowClassName, useRowSteps } from "../../stage/list-stage.tsx";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { signInRowDetail } from "../account/sign-in-copy.ts";
import { useLearner } from "../learner/use-learner-voice.ts";
import { accessRow } from "./access-row.ts";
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
  const { voice } = useLearner(connection);
  const navigate = useNavigate();
  const pass = accessRow(access, clock.now());
  const rows: readonly SettingsRow[] = [
    {
      page: "account",
      link: { to: session === null ? "/settings" : "/settings/account" },
      title: session?.email ?? "Sign in",
      detail: session === null ? signInRowDetail : "Signed in with email",
    },
    { page: "pass", link: { to: pass.to }, title: pass.title, detail: pass.detail },
    {
      page: "polite",
      link: { to: "/settings/polite" },
      title: "Polite word",
      detail: voice === undefined ? notSet : politeWords[voice].syllable.soundSpelling,
    },
    { page: "help", link: { to: "/settings/help" }, title: helpTitle },
  ];
  const step = useRowSteps(
    rows,
    rows.findIndex(({ page }) => page === open),
    ({ link }) => void navigate({ ...link, replace: true }),
  );
  useStageKeys(waiting ? {} : { ArrowDown: () => step(1), ArrowUp: () => step(-1) });

  return (
    <ListPane title="Settings" openId={open} memory={memory}>
      <ToThePlaces className="mb-2" />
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
  const isOn = useDeviceSwitch(setting);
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
      <SwitchTrack isOn={isOn} />
    </button>
  );
}

interface SettingsRow {
  readonly page: SettingsPage;
  readonly link: LinkProps;
  readonly title: string;
  readonly detail?: string;
}
