import { Link, useRouter, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { legalReturnStorageKey } from "../../legal/back-href.ts";
import type { LegalPageSlug } from "../../legal/legal-document.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";

export interface SettingsRowContentProps {
  title: string;
  detail?: string | undefined;
  /** Ends a row that leaves the app, instead of the chevron. */
  external?: boolean;
}

export interface SettingsLinkRowProps extends SettingsRowContentProps {
  to: NonNullable<LinkProps["to"]>;
  focusReturn: FocusReturn;
  /** The row's name in `focusReturn`, which gives it the focus back when the learner returns. */
  name: string;
}

export interface SettingsExternalRowProps extends SettingsRowContentProps {
  href: string;
}

export interface SettingsLegalRowProps extends SettingsRowContentProps {
  page: LegalPageSlug;
}

/** The classes of one whole-row target. Put rows in a `-mx-3` group, so their words meet the gutter. */
export const settingsRowClassName =
  "flex min-h-14 w-full items-center gap-3.5 rounded-3xl px-3 py-2.5 text-left wrap-anywhere transition-colors duration-120 ease-settle touch-control active:bg-muted";

/** The inside of a Settings row: its title, a quiet value under it, and where it leads. */
export function SettingsRowContent({ title, detail, external = false }: SettingsRowContentProps) {
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-ui-lead">{title}</span>
        {detail !== undefined && <span className="text-ui-sm text-muted-foreground">{detail}</span>}
      </span>
      {external ? (
        <ExternalIcon />
      ) : (
        <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
      )}
    </>
  );
}

/** A row that opens a screen of the app. */
export function SettingsLinkRow({ to, focusReturn, name, title, detail }: SettingsLinkRowProps) {
  return (
    <Link
      to={to}
      ref={(element) => focusReturn.returnFocus(name, element)}
      onClick={() => focusReturn.opened(name)}
      className={settingsRowClassName}
    >
      <SettingsRowContent title={title} detail={detail} />
    </Link>
  );
}

/** A row that opens a public legal page, whose Back link leads here again. */
export function SettingsLegalRow({ page, title, detail }: SettingsLegalRowProps) {
  return (
    <LegalLink page={page} className={settingsRowClassName}>
      <SettingsRowContent title={title} detail={detail} />
    </LegalLink>
  );
}

export interface LegalLinkProps {
  page: LegalPageSlug;
  className: string;
  children: ReactNode;
}

/** A link to a public legal page, which remembers this screen for the page's Back link. */
export function LegalLink({ page, className, children }: LegalLinkProps) {
  const { history } = useRouter();
  const href = `/${page}?from=app`;
  return (
    <a
      href={href}
      onClick={(event) => {
        rememberReturn();
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.push(href);
      }}
      className={className}
    >
      {children}
    </a>
  );
}

/** A row that opens a mail app or another website. */
export function SettingsExternalRow({ href, title, detail }: SettingsExternalRowProps) {
  return (
    <ExternalLink href={href} className={settingsRowClassName}>
      <SettingsRowContent title={title} detail={detail} external />
    </ExternalLink>
  );
}

export interface ExternalLinkProps {
  href: string;
  className: string;
  children: ReactNode;
}

/** A link that leaves the app: a website opens in its own tab, an address in the mail app. */
export function ExternalLink({ href, className, children }: ExternalLinkProps) {
  return (
    <a
      href={href}
      {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={className}
    >
      {children}
    </a>
  );
}

/** Ends what leads out of the app. */
export function ExternalIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4.5 shrink-0 text-muted-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

function rememberReturn(): void {
  try {
    window.sessionStorage.setItem(legalReturnStorageKey, window.location.pathname);
  } catch {
    return;
  }
}
