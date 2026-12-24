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
import { cn } from "../lib/utils.ts";
import { Chevron } from "./chevron.tsx";

export interface LegalPageProps {
  document: LegalDocument;
}

/**
 * The public legal page template (TOM-47): skip link, Back, title, meta line, a plain contents
 * list, always-expanded numbered sections, the contact block and the merchant-of-record footer.
 * It renders fully on the server, so the prerendered HTML reads without JavaScript. From 64rem the
 * contents list stands left of the text and marks the section being read; CSS alone moves it there.
 */
export function LegalPage({ document }: LegalPageProps) {
  const backHref = useBackHref();
  const currentSection = useCurrentSection(document.sections);
  return (
    <div className={pageClassName}>
      <a
        href="#content"
        className="sr-only z-10 rounded-sm bg-card px-3 underline focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:flex focus:min-h-11 focus:items-center lg:focus:left-28 lg:focus:z-30"
      >
        Skip to content
      </a>
      <Link
        to="/settings/help"
        className="z-20 hidden h-11 items-center gap-1.5 rounded-full px-3.5 font-medium select-none lg:fixed lg:top-6 lg:left-27.5 lg:flex"
      >
        <Chevron direction="back" className="size-5 shrink-0" />
        Help and legal
      </Link>
      <header className="mx-auto flex w-full max-w-144 items-center justify-between px-2 pt-[env(safe-area-inset-top)] lg:hidden">
        <a href={backHref} className="flex min-h-11 items-center gap-1 pr-3 pl-2 select-none">
          <Chevron direction="back" className="size-5 shrink-0" />
          Back
        </a>
        <Link to="/" className="flex min-h-11 items-center px-2 font-medium">
          StreetThai
        </Link>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-144 flex-col gap-6 px-4 pt-4 pb-8 lg:mx-0 lg:outline-none lg:max-w-180 lg:gap-0 lg:px-0 lg:pt-[calc(4rem+var(--stage-top))] grand:max-w-205"
      >
        <div className="flex flex-col gap-2 lg:gap-2.5">
          <h1 className="text-ui-lg font-medium lg:text-ui-title lg:leading-11.5">
            {document.title}
          </h1>
          <p className="text-ui-sm text-muted-foreground">
            Last updated {document.lastUpdated} · Effective {document.effective}
          </p>
          <p className="pt-2 lg:text-[1.25rem] lg:leading-7.25">{document.summary}</p>
        </div>
        <nav
          id="contents"
          aria-labelledby="contents-title"
          className="flex flex-col gap-1 lg:fixed lg:top-[calc(4.25rem+max(0rem,var(--stage-top)-0.875rem))] lg:bottom-0 lg:left-24 lg:w-70 lg:gap-0 lg:overflow-y-auto lg:overscroll-contain lg:pb-16 lg:pl-5 snug:w-80.5 roomy:w-84 grand:w-96"
        >
          <p
            id="contents-title"
            className="font-medium lg:px-3.5 lg:pb-2.5 lg:text-ui-sm lg:font-medium lg:text-muted-foreground"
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
                    "group/row flex min-h-11 items-center underline underline-offset-2 lg:gap-1 lg:rounded-[1.125rem] lg:py-2.5 lg:pr-3 lg:pl-3.5 lg:no-underline lg:transition-colors lg:duration-120 lg:ease-settle lg:hover:bg-muted lg:focus-visible:-outline-offset-2 lg:focus-visible:outline-foreground grand:min-h-12.5 grand:text-ui-lead-lg lg:dark:hover:bg-card",
                    section.id === currentSection &&
                      "lg:bg-tab-pill lg:font-medium lg:hover:bg-tab-pill lg:dark:hover:bg-tab-pill lg:forced-colors:outline-1",
                  )}
                >
                  <span className="min-w-0 flex-1">{section.title}</span>
                  <span aria-hidden="true" className="hidden w-4 shrink-0 justify-end lg:flex">
                    <span className="size-2.5 rounded-full bg-foreground not-group-aria-[current=true]/row:hidden" />
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex flex-col gap-8 lg:gap-0 lg:text-ui-lead lg:leading-6.75">
          {document.sections.map((section) => (
            <section key={section.id} aria-labelledby={section.id} className="flex flex-col gap-2">
              <h2
                id={section.id}
                tabIndex={-1}
                className="scroll-mt-4 font-medium lg:scroll-mt-16 lg:outline-none lg:pt-8 lg:text-[1.25rem] lg:leading-6.5"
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
        className="mx-auto w-[calc(100%-2rem)] max-w-136 rounded-md border bg-card p-4 lg:mx-0 lg:w-full lg:max-w-180 lg:rounded-[1.625rem] lg:border-0 lg:px-5.5 lg:py-5 grand:max-w-205"
      >
        <h2 id="contact-title" className="font-medium">
          {document.contact.title}
        </h2>
        <p className="mt-2">
          Email{" "}
          <a href={`mailto:${supportEmail}`} className="underline underline-offset-2 wrap-anywhere">
            {supportEmail}
          </a>
          . We reply in English.
        </p>
        {document.contact.note === undefined ? null : (
          <p className="mt-2 text-ui-sm text-muted-foreground">{document.contact.note}</p>
        )}
        <p className="mt-2 text-ui-sm text-muted-foreground">StreetThai is run by {sellerLine}.</p>
      </aside>
      <footer className="mx-auto mt-6 flex w-[calc(100%-2rem)] max-w-136 flex-col gap-3 border-t pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))] text-ui-sm lg:mx-0 lg:w-full lg:max-w-180 lg:pb-16 grand:max-w-205">
        <p>
          {sellerLine} · Sold by {merchantOfRecord}, our merchant of record.
        </p>
        <p className="text-muted-foreground">English is the binding version.</p>
        <ul className="flex gap-4">
          {legalPageSlugs.map((slug) => (
            <li key={slug} className="flex min-h-11 items-center">
              {slug === document.slug ? (
                <span aria-current="page" className="text-muted-foreground">
                  {footerLabels[slug]}
                </span>
              ) : (
                <Link to={`/${slug}`} className="underline underline-offset-2">
                  {footerLabels[slug]}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </footer>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 left-24 hidden h-16 bg-linear-to-b from-transparent to-background lg:block"
      />
    </div>
  );
}

/** `--stage-top` is `headingTop` of the desktop stages, which these pages need without JavaScript. */
const pageClassName =
  "flex min-h-dvh flex-col bg-background text-foreground lg:pr-10 lg:pl-80 lg:[--stage-top:1.75rem] snug:pr-14 snug:pl-94.5 roomy:pl-98 grand:pr-22 grand:pl-118 lg:[@media(height<43.75rem)]:[--stage-top:0.625rem] lg:[@media(43.75rem<=height<48.75rem)]:[--stage-top:0.875rem] lg:[@media(50rem<height<62.5rem)]:[--stage-top:3.75rem] lg:[@media(height>=62.5rem)]:[--stage-top:6.875rem]";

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
        <div className="flex flex-col gap-2 pt-2 lg:-mb-0.5 lg:gap-1 lg:pt-2.5">
          <h3 id={block.id} className="text-ui-sm font-medium lg:text-ui-md lg:font-medium">
            {block.title}
          </h3>
          {block.blocks.map((paragraph) => (
            <p key={paragraphKey(paragraph.text)}>{renderInline(paragraph.text)}</p>
          ))}
        </div>
      );
    case "table":
      return <ProcessorTable table={block} />;
  }
}

interface ProcessorTableProps {
  table: LegalTable;
}

function ProcessorTable({ table }: ProcessorTableProps) {
  const captionId = `${table.id}-caption`;
  return (
    <div className="flex flex-col gap-2 pt-2">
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
        <table className="w-full min-w-[774px] snug:min-w-0 border-collapse text-left text-ui-sm">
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

const firstColumnClass = "w-34 border-r min-[360px]:sticky min-[360px]:left-0";

function renderInline(text: readonly Inline[]): ReactNode[] {
  return text.map((run, index) =>
    typeof run === "string" ? (
      run
    ) : (
      <a
        key={`${run.href}-${index}`}
        href={run.href}
        className="underline underline-offset-2 wrap-anywhere"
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
