import { parseCopyData, parseEntry, type CopyData } from "./diary.parse.ts";

/** The entries in the form that stands in the file, where nothing in them can end the element around it. */
export function copyDataElement({ day, at, entries }: CopyData): string {
  const text = JSON.stringify({ version: 1, day, at, entries: entries.map(parseEntry) });
  return `<script type="application/json" id="${elementId}">${text.replaceAll("<", "\\u003c")}</script>`;
}

/** The entries of a file, or `undefined` when it is no copy of *My Days*. It looks at the text only. */
export function readCopy(file: string): CopyData | undefined {
  const [, text] = element.exec(file) ?? [];
  return text === undefined ? undefined : parseCopyData(text);
}

const elementId = "streetthai-my-days";

const element = new RegExp(`<script\\b[^>]*\\bid=["']?${elementId}\\b[^>]*>([^<]*)</script>`, "i");
