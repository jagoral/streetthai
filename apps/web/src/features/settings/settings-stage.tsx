import { ConversationLink, conversationTitle } from "../conversation/conversation-link.tsx";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import type { ReactNode, RefObject } from "react";
import { Chevron } from "../../components/chevron.tsx";
import type { LegalPageSlug } from "../../legal/legal-document.ts";
import { cn } from "../../lib/utils.ts";
import { headingTop } from "../../stage/stage-frame.tsx";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageGap, StageTitle } from "../paywall/stage-parts.tsx";
import { ExternalIcon, ExternalLink, LegalLink } from "./settings-row.tsx";

export interface SettingsTitleProps {
  title?: RefObject<HTMLHeadingElement | null>;
  children: string;
}

/** The title of a Settings page on the stage, at the height that the window gives it. */
export function SettingsTitle({ title, children }: SettingsTitleProps) {
  const window = useStageWindow();
  return (
    <>
      <StageGap size={headingTop(window)} />
      <StageTitle {...(title === undefined ? {} : { ref: title })}>{children}</StageTitle>
    </>
  );
}

/** The size of a sentence on a Settings page. */
export const settingsTextClassName = "text-ui-lead grand:text-[1.25rem] grand:leading-7";

/** The size of a short label on a Settings page. */
export const settingsLabelClassName = "text-ui-sm grand:text-ui-md grand:leading-5";

/** The focus ring and the press of a button on a Settings page. */
export const settingsButtonClassName =
  "flex shrink-0 items-center justify-center rounded-full px-8.5 font-medium whitespace-nowrap transition-[scale] duration-120 ease-settle select-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground active:scale-98 motion-reduce:active:scale-100";

export interface WaysOnProps {
  children: ReactNode;
}

/** Two cards side by side that lead away from the page. */
export function WaysOn({ children }: WaysOnProps) {
  return (
    <div className="grid shrink-0 grid-cols-[repeat(auto-fit,minmax(min(100%,max(15rem,40%)),1fr))] gap-4">
      {children}
    </div>
  );
}

export interface WayOnProps {
  title: string;
  detail?: string;
}

export interface ExternalCardProps extends WayOnProps {
  href: string;
}

export interface LegalCardProps extends WayOnProps {
  page: LegalPageSlug;
}

/** A card that opens a mail app or another website. */
export function ExternalCard({ href, title, detail }: ExternalCardProps) {
  return (
    <ExternalLink href={href} className={wayOnClassName}>
      <CardWords title={title} detail={detail} />
      <ExternalIcon />
    </ExternalLink>
  );
}

/** A card that opens a public legal page. */
export function LegalCard({ page, title, detail }: LegalCardProps) {
  return (
    <LegalLink page={page} className={wayOnClassName}>
      <CardWords title={title} detail={detail} />
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </LegalLink>
  );
}

/** A card that opens the Sound Spelling intro. It is not there while the intro is not complete. */
export function SoundsCard() {
  return (
    <SoundsLink name="help-sounds" className={wayOnClassName}>
      <CardWords title={soundsTitle} detail={undefined} />
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </SoundsLink>
  );
}

/** A card that opens the first conversation. It is not there while the conversation is not complete. */
export function ConversationCard() {
  return (
    <ConversationLink name="help-conversation" className={wayOnClassName}>
      <CardWords title={conversationTitle} detail={undefined} />
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </ConversationLink>
  );
}

/** The white card of a Settings page, without its height. */
export const settingsCardClassName =
  "flex items-center rounded-[1.625rem] bg-card px-5.5 text-card-foreground transition-colors duration-120 ease-settle hover:bg-muted/70 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground";

const wayOnClassName = cn(settingsCardClassName, "min-h-19 gap-3.5 py-3.5");

interface CardWordsProps {
  title: string;
  detail: string | undefined;
}

function CardWords({ title, detail }: CardWordsProps) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-px wrap-anywhere">
      <span className="text-ui-lead font-medium grand:text-[1.25rem] grand:leading-6.5">
        {title}
      </span>
      {detail !== undefined && (
        <span className={cn(settingsLabelClassName, "text-muted-foreground")}>{detail}</span>
      )}
    </span>
  );
}
