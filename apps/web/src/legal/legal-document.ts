/**
 * The three public legal pages, keyed by their path segment.
 */
export const legalPageSlugs = ["terms", "privacy", "refund"] as const;

export type LegalPageSlug = (typeof legalPageSlugs)[number];

/** They stand apart from the texts, because the app knows the title of every page from its start. */
export const legalTitles = {
  terms: "Terms of Service",
  privacy: "Privacy Policy",
  refund: "Refund Policy",
} as const satisfies Record<LegalPageSlug, string>;

/**
 * A run of text, or a link inside a paragraph or table cell.
 */
export type Inline = string | { text: string; href: string };

export interface LegalTable {
  kind: "table";
  id: string;
  caption: string;
  columns: readonly string[];
  rows: readonly (readonly Inline[][])[];
}

export interface LegalParagraph {
  kind: "paragraph";
  text: readonly Inline[];
}

export interface LegalSubsection {
  kind: "subsection";
  id: string;
  title: string;
  blocks: readonly LegalParagraph[];
}

export type LegalBlock = LegalParagraph | LegalSubsection | LegalTable;

export interface LegalSection {
  id: string;
  title: string;
  blocks: readonly LegalBlock[];
}

/**
 * One legal page as typed data, rendered by the shared `LegalPage` template.
 */
export interface LegalDocument {
  slug: LegalPageSlug;
  title: string;
  lastUpdated: string;
  effective: string;
  summary: string;
  sections: readonly LegalSection[];
  contact: { title: string; note?: string };
}

/**
 * A paragraph built from text runs and links.
 */
export function p(...text: Inline[]): LegalParagraph {
  return { kind: "paragraph", text };
}

/**
 * A link inside a paragraph or table cell.
 */
export function link(text: string, href: string): Inline {
  return { text, href };
}
