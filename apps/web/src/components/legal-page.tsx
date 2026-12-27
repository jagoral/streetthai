import { helpTitle } from "../features/settings/help-title.ts";
import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { legalReturnStorageKey, resolveBackHref } from "../legal/back-href.ts";
import {
  legalPageSlugs,
  type Inline,
  type LegalBlock,
  type LegalDocument,
  type LegalPageSlug,
  type LegalTable,
} from "../legal/legal-document.ts";
import { merchantOfRecord, sellerLine, supportEmail } from "../legal/seller.ts";
import { useCurrentSection } from "../legal/use-current-section.ts";
import { StartedMark } from "../features/landing/landing-marks.tsx";
import { cn } from "../lib/utils.ts";
import { iconButtonClassName } from "./action-class.ts";
import { Chevron } from "./chevron.tsx";
import { LegalContentsSheet } from "./legal-contents-sheet.tsx";
import { LogoMark } from "./logo-mark.tsx";

export interface LegalPageProps {
  document: LegalDocument;
}

/**
 * The public legal page template (TOM-47): skip link, Back, title, meta line, always-expanded numbered
 * sections, the contact block and the merchant-of-record footer. It renders fully on the server, so the
 * prerendered HTML reads without JavaScript. A phone opens the contents in a sheet; from 1024px they stand
 * left of the text. Both mark the section being read.
 */
export function LegalPage({ document }: LegalPageProps) {
  const backHref = useBackHref();
  const currentSection = useCurrentSection(document.sections);
  return (
    <div className={pageClassName}>
      <StartedMark />
      <a
        href="#content"
        className="sr-only z-20 rounded-sm bg-card px-3 underline focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:flex focus:min-h-11 focus:items-center lg:focus:left-28 lg:focus:z-30 landing:focus:left-4"
      >
        Skip to content
      </a>
      <Link to="/settings/help" className={cn(backLinkClassName, "lg:left-27.5 landing:hidden")}>
        <Chevron direction="back" className="size-5 shrink-0" />
        {helpTitle}
      </Link>
      <Link to="/" className={cn(backLinkClassName, "lg:left-3.5 not-landing:hidden")}>
        <Chevron direction="back" className="size-5 shrink-0" />
        Back
      </Link>
      <header className="scroll-fade-top sticky top-0 z-10 bg-background pt-[env(safe-area-inset-top,0px)] lg:hidden">
        <div className="mx-auto flex min-h-13 w-full max-w-144 items-center justify-between px-3">
          <a href={backHref} aria-label="Back" className={iconButtonClassName}>
            <Chevron direction="back" className="size-5.5" />
          </a>
          <LegalContentsSheet sections={document.sections} current={currentSection} />
        </div>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-144 flex-col gap-10 px-6 pt-3 lg:mx-0 lg:outline-none lg:max-w-180 lg:gap-0 lg:px-0 lg:pb-8 lg:pt-[calc(4rem+var(--stage-top))] grand:max-w-205"
      >
        <div className="flex flex-col gap-2 lg:gap-2.5">
          <h1 tabIndex={-1} className="text-ui-xl outline-none lg:text-ui-title lg:leading-11.5">
            {document.title}
          </h1>
          <p className="text-ui-sm text-muted-foreground">
            Last updated {document.lastUpdated} · Effective {document.effective}
          </p>
          <p className="pt-5 text-ui-lead leading-7 lg:pt-2 lg:text-[1.25rem] lg:leading-7.25">
            {document.summary}
          </p>
        </div>
        <nav
          id="contents"
          aria-labelledby="contents-title"
          className="hidden lg:fixed lg:flex lg:flex-col lg:top-[calc(4.25rem+max(0rem,var(--stage-top)-0.875rem))] lg:bottom-0 lg:left-24 landing:left-0 lg:w-70 lg:overflow-y-auto lg:overscroll-contain lg:pb-16 lg:pl-5 snug:w-80.5 roomy:w-84 grand:w-96"
        >
          <p
            id="contents-title"
            className="px-3.5 pb-2.5 text-ui-sm font-medium text-muted-foreground"
          >
            On this page
          </p>
          <ol className="flex flex-col">
            {document.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={section.id === currentSection ? "true" : undefined}
                  className={cn(
                    "group/row flex min-h-11 items-center gap-1 rounded-[1.125rem] py-2.5 pr-3 pl-3.5 transition-colors duration-120 ease-settle hover:bg-muted focus-visible:-outline-offset-2 focus-visible:outline-foreground grand:min-h-12.5 grand:text-ui-lead-lg dark:hover:bg-card",
                    section.id === currentSection &&
                      "bg-tab-pill font-medium hover:bg-tab-pill dark:hover:bg-tab-pill forced-colors:outline-1",
                  )}
                >
                  <span className="min-w-0 flex-1">{section.title}</span>
                  <span aria-hidden="true" className="flex w-4 shrink-0 justify-end">
                    <span className="size-2.5 rounded-full bg-foreground not-group-aria-[current=true]/row:hidden" />
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex flex-col gap-10 leading-6.5 lg:gap-0 lg:text-ui-lead lg:leading-6.75">
          {document.sections.map((section) => (
            <section
              key={section.id}
              aria-labelledby={section.id}
              className="flex flex-col gap-2.5 lg:gap-2"
            >
              <h2
                id={section.id}
                tabIndex={-1}
                className="scroll-mt-[calc(4rem+env(safe-area-inset-top,0px))] text-ui-lead font-medium outline-none lg:scroll-mt-16 lg:pt-8 lg:text-[1.25rem] lg:leading-6.5"
              >
                {section.title}
              </h2>
              {section.blocks.map((block) => (
                <Block key={blockKey(block)} block={block} />
              ))}
            </section>
          ))}
        </div>
      </main>
      <aside
        aria-labelledby="contact-title"
        className="mx-auto flex w-full max-w-144 flex-col gap-2.5 px-6 pt-10 leading-6.5 lg:mx-0 lg:block lg:max-w-180 lg:rounded-[1.625rem] lg:bg-card lg:px-5.5 lg:py-5 lg:leading-5.5 grand:max-w-205"
      >
        <h2 id="contact-title" className="text-ui-lead font-medium lg:text-ui-md lg:font-medium">
          {document.contact.title}
        </h2>
        <p className="lg:mt-2">
          Email{" "}
          <a
            href={`mailto:${supportEmail}`}
            className="underline transition-opacity duration-120 ease-settle max-lg:active:opacity-60 underline-offset-2 wrap-anywhere"
          >
            {supportEmail}
          </a>
          . We reply in English.
        </p>
        {document.contact.note === undefined ? null : (
          <p className="text-ui-sm lg:mt-2 text-muted-foreground">{document.contact.note}</p>
        )}
        <p className="text-ui-sm lg:mt-2 text-muted-foreground">
          StreetThai is run by {sellerLine}.
        </p>
      </aside>
      <footer className="mx-auto flex w-full max-w-144 flex-col gap-2 px-6 pt-18 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] text-ui-sm lg:mx-0 lg:mt-6 lg:max-w-180 lg:gap-3 lg:border-t lg:px-0 lg:pt-4 lg:pb-16 grand:max-w-205">
        <p className="text-muted-foreground lg:text-foreground">
          {sellerLine} · Sold by {merchantOfRecord}, our merchant of record.
        </p>
        <p className="text-muted-foreground">English is the binding version.</p>
        <ul className="flex flex-wrap gap-x-5 lg:gap-x-4">
          {legalPageSlugs.map((slug) => (
            <li key={slug} className="flex min-h-11 items-center max-lg:min-w-11">
              {slug === document.slug ? (
                <span aria-current="page" className="text-muted-foreground">
                  {footerLabels[slug]}
                </span>
              ) : (
                <Link
                  to={`/${slug}`}
                  className="underline transition-opacity duration-120 ease-settle max-lg:active:opacity-60 underline-offset-2 max-lg:flex max-lg:min-h-11 max-lg:items-center"
                >
                  {footerLabels[slug]}
                </Link>
              )}
            </li>
          ))}
        </ul>
        <Link
          to="/"
          aria-label="StreetThai"
          className="touch-control flex size-11 items-center rounded-xl transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 lg:hidden"
        >
          <LogoMark className="h-5.5 w-7" />
        </Link>
      </footer>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 left-24 hidden landing:left-0 h-16 bg-linear-to-b from-transparent to-background lg:block"
      />
    </div>
  );
}

const backLinkClassName =
  "z-20 hidden h-11 items-center gap-1.5 rounded-full px-3.5 font-medium select-none lg:fixed lg:top-6 lg:flex";

/** `--stage-top` is `headingTop` of the desktop stages, which these pages need without JavaScript. */
const pageClassName =
  "flex min-h-dvh flex-col bg-background text-foreground max-lg:wrap-anywhere lg:pr-10 lg:pl-80 lg:[--stage-top:1.75rem] snug:pr-14 snug:pl-94.5 roomy:pl-98 grand:pr-22 grand:pl-118 lg:[@media(height<43.75rem)]:[--stage-top:0.625rem] lg:[@media(43.75rem<=height<48.75rem)]:[--stage-top:0.875rem] lg:[@media(50rem<height<62.5rem)]:[--stage-top:3.75rem] lg:[@media(height>=62.5rem)]:[--stage-top:6.875rem]";

const footerLabels = {
  terms: "Terms",
  privacy: "Privacy",
  refund: "Refund",
} as const satisfies Record<LegalPageSlug, string>;

function useBackHref(): string {
  const [href, setHref] = useState("/");
  useEffect(() => {
    setHref(resolveBackHref(window.location.search, readStoredReturnUrl()));
  }, []);
  return href;
}

function readStoredReturnUrl(): string | null {
  try {
    return window.sessionStorage.getItem(legalReturnStorageKey);
  } catch {
    return null;
  }
}

interface BlockProps {
  block: LegalBlock;
}

function Block({ block }: BlockProps) {
  switch (block.kind) {
    case "paragraph":
      return <p>{renderInline(block.text)}</p>;
    case "subsection":
      return (
        <div className="flex flex-col gap-1 pt-2 lg:-mb-0.5 lg:pt-2.5">
          <h3 id={block.id} className="text-ui-sm font-medium lg:text-ui-md lg:font-medium">
            {block.title}
          </h3>
          {block.blocks.map((paragraph) => (
            <p key={paragraphKey(paragraph.text)}>{renderInline(paragraph.text)}</p>
          ))}
        </div>
      );
    case "table":
      return (
        <>
          <ProcessorList table={block} />
          <ProcessorTable table={block} />
        </>
      );
  }
}

interface ProcessorTableProps {
  table: LegalTable;
}

/** The table on a phone: one block for each company, with every fact in sight. */
function ProcessorList({ table: { caption, columns, rows } }: ProcessorTableProps) {
  return (
    <div className="flex flex-col gap-5 pt-4 lg:hidden">
      <p className="text-ui-sm font-medium">
        {caption} ({rows.length})
      </p>
      <ul aria-label={caption} className="flex flex-col gap-5">
        {rows.map(([name = [], purpose = [], ...facts]) => {
          const links = facts.pop() ?? [];
          const hasOneLink = links.length === 1;
          return (
            <li key={cellText(name)} className="flex flex-col">
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
                <p className="text-ui-md font-medium">{renderInline(name)}</p>
                {hasOneLink && <CompanyLinks links={links} />}
              </div>
              <p className="text-ui-md">{renderInline(purpose)}</p>
              <dl className="flex flex-col gap-1.5 pt-2.5 text-ui-sm">
                {facts.map((fact, index) => (
                  <div key={columns[index + 2]} className="flex flex-wrap gap-x-3">
                    <dt className="w-31 text-muted-foreground">{columns[index + 2]}</dt>
                    <dd className="min-w-31 flex-1">{renderInline(fact)}</dd>
                  </div>
                ))}
              </dl>
              {!hasOneLink && (
                <div className="flex flex-wrap">
                  <CompanyLinks links={links} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface CompanyLinksProps {
  links: readonly Inline[];
}

function CompanyLinks({ links }: CompanyLinksProps) {
  return links.map((run) =>
    typeof run === "string" ? (
      <span key={run} className="flex items-center whitespace-pre">
        {run}
      </span>
    ) : (
      <a
        key={run.href}
        href={run.href}
        className="flex min-h-11 min-w-11 items-center text-ui-md underline transition-opacity duration-120 ease-settle max-lg:active:opacity-60 underline-offset-4"
      >
        {run.text}
      </a>
    ),
  );
}

function ProcessorTable({ table }: ProcessorTableProps) {
  const captionId = `${table.id}-caption`;
  return (
    <div className="hidden flex-col gap-2 pt-2 lg:flex">
      <div className="flex flex-col gap-0.5 text-ui-sm">
        <p id={captionId} className="font-medium">
          {table.caption} ({table.rows.length})
        </p>
        <p className="text-muted-foreground snug:hidden">Scroll sideways for more</p>
      </div>
      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className="overflow-x-auto overscroll-x-contain rounded-md border border-input bg-card"
      >
        <table className="w-full min-w-[774px] snug:min-w-0 border-collapse text-left text-ui-sm [&_a]:wrap-normal">
          <thead className="bg-muted">
            <tr>
              {table.columns.map((column, index) => (
                <th
                  key={column}
                  scope="col"
                  className={`border-b px-3 py-2.5 font-medium ${index === 0 ? firstColumnClass : ""}`}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={cellText(row[0] ?? [])} className="border-b last:border-b-0">
                {row.map((cell, index) =>
                  index === 0 ? (
                    <th
                      key={table.columns[index]}
                      scope="row"
                      className={`bg-card px-3 py-2.5 align-top font-medium ${firstColumnClass}`}
                    >
                      {renderInline(cell)}
                    </th>
                  ) : (
                    <td key={table.columns[index]} className="px-3 py-2.5 align-top">
                      {renderInline(cell)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const firstColumnClass = "sticky left-0 w-34 border-r";

function renderInline(text: readonly Inline[]): ReactNode[] {
  return text.map((run, index) =>
    typeof run === "string" ? (
      run
    ) : (
      <a
        key={`${run.href}-${index}`}
        href={run.href}
        className="underline transition-opacity duration-120 ease-settle max-lg:active:opacity-60 underline-offset-2 wrap-anywhere"
      >
        {run.text}
      </a>
    ),
  );
}

function blockKey(block: LegalBlock): string {
  return block.kind === "paragraph" ? paragraphKey(block.text) : block.id;
}

function paragraphKey(text: readonly Inline[]): string {
  return cellText(text).slice(0, 40);
}

function cellText(text: readonly Inline[]): string {
  return text.map((run) => (typeof run === "string" ? run : run.text)).join("");
}
