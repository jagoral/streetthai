import { helpTitle } from "./help-title.ts";
import { paddleBuyerPortalUrl, supportEmail } from "../../legal/refund.ts";
import { cn } from "../../lib/utils.ts";
import { SettingsDesktop, type SettingsListProps } from "./settings-desktop.tsx";
import { ExternalIcon, ExternalLink } from "./settings-row.tsx";
import {
  ExternalCard,
  LegalCard,
  SettingsTitle,
  ConversationCard,
  SoundsCard,
  WaysOn,
  settingsCardClassName,
  settingsLabelClassName,
  settingsTextClassName,
} from "./settings-stage.tsx";

/** Help and legal on a desktop: support first, then receipts, the legal pages and the licences. */
export function HelpStage(list: SettingsListProps) {
  return (
    <SettingsDesktop open="help" isStatic {...list}>
      <SettingsTitle>{helpTitle}</SettingsTitle>
      <div className="flex flex-col gap-4 pt-6 snug:pt-7 roomy:pt-8 grand:pt-9">
        <SoundsCard />
        <ConversationCard />
        <ExternalLink
          href={`mailto:${supportEmail}`}
          className={cn(settingsCardClassName, "gap-4 pt-5 pb-5.5")}
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1 wrap-anywhere">
            <span className="text-ui-lead font-medium grand:text-[1.25rem] grand:leading-6.5">
              Contact us
            </span>
            <span className="text-ui-xl snug:text-ui-xl-wide grand:text-ui-title">
              {supportEmail}
            </span>
            <span className={cn(settingsTextClassName, "text-muted-foreground")}>
              We reply in English.
            </span>
          </span>
          <ExternalIcon />
        </ExternalLink>
        <WaysOn>
          <ExternalCard
            href={paddleBuyerPortalUrl}
            title="Receipts and invoices"
            detail="Opens Paddle"
          />
          <LegalCard page="terms" title="Terms" />
        </WaysOn>
        <WaysOn>
          <LegalCard page="privacy" title="Privacy" />
          <LegalCard page="refund" title="Refunds" />
        </WaysOn>
      </div>
      <div
        className={cn(
          settingsLabelClassName,
          "flex flex-col gap-1 pt-8 text-muted-foreground roomy:pt-10 grand:pt-12",
        )}
      >
        <h3 className="font-medium">Licences</h3>
        <ul className="flex flex-col gap-1 leading-5.5">
          <li>Schibsted Grotesk · SIL Open Font License 1.1</li>
          <li>Noto Sans, Noto Sans Thai Looped · SIL Open Font License 1.1</li>
          <li>Click sounds by Josh W. Comeau · MIT License</li>
        </ul>
      </div>
    </SettingsDesktop>
  );
}
