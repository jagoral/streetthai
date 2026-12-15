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

export interface LegalPageProps {
  document: LegalDocument;
}

/**
 * The public legal page template (TOM-47): skip link, Back, title, meta line, a plain contents
 * list, always-expanded numbered sections, the contact block and the merchant-of-record footer.
 * It renders fully on the server, so the prerendered HTML reads without JavaScript.
 */
export function LegalPage({ document }: LegalPageProps) {
  const backHref = useBackHref();
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#content"
        className="sr-only z-10 rounded-sm bg-card px-3 underline focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:flex focus:min-h-11 focus:items-center"
      >
        Skip to content
      </a>
      <header className="mx-auto flex w-full max-w-144 items-center justify-between px-2 pt-[env(safe-area-inset-top)]">
        <a href={backHref} className="flex min-h-11 items-center gap-1 pr-3 pl-2 select-none">
          <ChevronLeft />
          Back
        </a>
        <Link to="/" className="flex min-h-11 items-center px-2 font-medium">
          StreetThai
        </Link>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-144 flex-col gap-6 px-4 pt-4 pb-8"
      >
        <div className="flex flex-col gap-2">
          <h1 className="text-ui-lg font-medium">{document.title}</h1>
          <p className="text-ui-sm text-muted-foreground">
            Last updated {document.lastUpdated} · Effective {document.effective}
          </p>
          <p className="pt-2">{document.summary}</p>
        </div>
        <nav id="contents" aria-labelledby="contents-title" className="flex flex-col gap-1">
          <p id="contents-title" className="font-medium">
            On this page
          </p>
          <ol className="flex flex-col">
            {document.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex min-h-11 items-center underline underline-offset-2"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex flex-col gap-8">
          {document.sections.map((section) => (
            <section key={section.id} aria-labelledby={section.id} className="flex flex-col gap-2">
              <h2 id={section.id} tabIndex={-1} className="scroll-mt-4 font-medium">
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
        className="mx-auto w-[calc(100%-2rem)] max-w-136 rounded-md border bg-card p-4"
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
      <footer className="mx-auto mt-6 flex w-[calc(100%-2rem)] max-w-136 flex-col gap-3 border-t pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))] text-ui-sm">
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
    </div>
  );
}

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
        <div className="flex flex-col gap-2 pt-2">
          <h3 id={block.id} className="text-ui-sm font-medium">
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
    <div className="flex flex-col gap-2 pt-2 lg:relative lg:left-1/2 lg:w-200 lg:max-w-[calc(100vw-2rem)] lg:-translate-x-1/2">
      <div className="flex flex-col gap-0.5 text-ui-sm">
        <p id={captionId} className="font-medium">
          {table.caption} ({table.rows.length})
        </p>
        <p className="text-muted-foreground lg:hidden">Scroll sideways for more</p>
      </div>
      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className="overflow-x-auto overscroll-x-contain rounded-md border border-input bg-card"
      >
        <table className="w-full min-w-[774px] border-collapse text-left text-ui-sm">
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

function ChevronLeft() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M15 6l-6 6 6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
