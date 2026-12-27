import { helpTitle } from "./help-title.ts";
import { paddleBuyerPortalUrl, supportEmail } from "../../legal/refund.ts";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { ConversationLink, conversationTitle } from "../conversation/conversation-link.tsx";
import {
  SettingsExternalRow,
  SettingsLegalRow,
  SettingsRowContent,
  settingsRowClassName,
} from "./settings-row.tsx";
import { SettingsScreen } from "./settings-screen.tsx";

/** Support, the legal pages, receipts and the font licences. */
export function HelpScreen() {
  return (
    <SettingsScreen slot="settings-help">
      <h1 tabIndex={-1} className="pt-2 pb-3.5 text-ui-xl outline-none">
        {helpTitle}
      </h1>
      <div className="-mx-3">
        <SoundsLink name="help-sounds" className={settingsRowClassName}>
          <SettingsRowContent title={soundsTitle} />
        </SoundsLink>
        <ConversationLink name="help-conversation" className={settingsRowClassName}>
          <SettingsRowContent title={conversationTitle} />
        </ConversationLink>
        <SettingsExternalRow
          href={`mailto:${supportEmail}`}
          title="Contact us"
          detail={`${supportEmail} · We reply in English.`}
        />
        <SettingsExternalRow
          href={paddleBuyerPortalUrl}
          title="Receipts and invoices"
          detail="Opens Paddle"
        />
      </div>
      <div className="-mx-3 pt-4.5">
        <SettingsLegalRow page="terms" title="Terms" />
        <SettingsLegalRow page="privacy" title="Privacy" />
        <SettingsLegalRow page="refund" title="Refunds" />
      </div>
      <h2 className="pt-8.5 pb-2 text-ui-sm font-medium text-muted-foreground">Licences</h2>
      <ul className="flex flex-col gap-2 text-ui-sm text-muted-foreground">
        <li>Schibsted Grotesk · SIL Open Font License 1.1</li>
        <li>Noto Sans, Noto Sans Thai Looped · SIL Open Font License 1.1</li>
        <li>Click sounds by Josh W. Comeau · MIT License</li>
      </ul>
    </SettingsScreen>
  );
}
