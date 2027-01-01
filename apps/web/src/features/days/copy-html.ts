import type { Syllable, TalkLine, Voice } from "@streetthai/content";
import { designTokens, tones } from "@streetthai/ui";
import { copyDataElement } from "./copy-data.ts";
import { dateAndMonth, longDate, monthAndYear, monthOf, shortDate } from "./day-words.ts";
import type { DiaryEntry } from "./diary-entry.ts";
import { rowWords } from "./diary-words.ts";
import type { LastCopy } from "./diary.parse.ts";

export interface CopyParts {
  readonly entries: readonly DiaryEntry[];
  readonly copy: LastCopy;
  readonly voice: Voice;
  readonly lineOf: (id: string, voice: Voice) => TalkLine | undefined;
  /** The SVG files by the names of the pictures. */
  readonly pictures: ReadonlyMap<string, string>;
  readonly pictureColours: string;
  /** The clips by their URLs, as data. `undefined` is one that could not be loaded, and a missing one had no room. */
  readonly sounds: ReadonlyMap<string, string | undefined>;
}

/** What the voices say in an entry. A real person has the voice that is not the one of the Learner. */
export function spokenIn(
  entry: DiaryEntry,
  { voice, lineOf }: Pick<CopyParts, "voice" | "lineOf">,
): readonly TalkLine[] {
  if (entry.kind === "talk") return [];
  if (entry.kind === "real")
    return [lineOf(entry.line, voice === "female" ? "male" : "female") ?? []].flat();
  return [entry.line, entry.more?.line].flatMap((id) =>
    id === undefined ? [] : (lineOf(id, voice) ?? []),
  );
}

export function copyHtml(parts: CopyParts): string {
  const { entries, copy, pictures, pictureColours, sounds } = parts;
  const ids = new Map(entries.map((entry, place) => [entry, `entry-${place}`]));
  const symbols = new Map(
    [...pictures].map(([name, file], place) => [name, { id: `picture-${place}`, file }]),
  );
  const spoken = entries.flatMap((entry) =>
    spokenIn(entry, parts).map((line) => ({ entry, line })),
  );
  const newestWith = new Map(
    spoken.toReversed().map(({ entry, line }) => [line.spoken.clip.url, entry]),
  );

  function sound(entry: DiaryEntry, { spoken: { clip } }: TalkLine): string {
    const newest = newestWith.get(clip.url) ?? entry;
    if (!sounds.has(clip.url)) return "";
    const data = sounds.get(clip.url);
    if (data === undefined) return "<p>This sound was not on the phone when the copy was made.</p>";
    if (newest !== entry)
      return `<p><a href="#${ids.get(newest)}">Its sound stands at ${shortDate(newest.day)}.</a></p>`;
    return `<audio controls preload="none" aria-label="Hear it" src="${data}"></audio>`;
  }

  function said(entry: DiaryEntry, id: string | undefined): string {
    const line = id === undefined ? undefined : spokenIn(entry, parts).find((one) => one.id === id);
    if (line === undefined) return "";
    const { thai, syllables } = line.spoken;
    return `<p lang="th">${escaped(thai)}</p><p class="sounds">${syllables.map(syllable).join("")}</p>${sound(entry, line)}`;
  }

  function picture(name: string): string {
    const symbol = symbols.get(name);
    return symbol === undefined ? "" : `<svg aria-hidden="true"><use href="#${symbol.id}"/></svg>`;
  }

  function article(entry: DiaryEntry): string {
    const { title, below } = rowWords(entry);
    const heading = `<h3>${escaped(title)}</h3>`;
    const inside =
      entry.kind === "day"
        ? `${picture(entry.picture)}<p>${longDate(entry.day)}</p>${asked(entry)}${heading}${said(entry, entry.line)}${ownWord(entry)}${
            entry.more === undefined
              ? ""
              : `<p>You also said: ${escaped(entry.more.english)}</p>${said(entry, entry.more.line)}`
          }`
        : entry.kind === "real"
          ? `<p>${escaped(below)}</p>${heading}${said(entry, entry.line)}`
          : `${picture(entry.picture)}<p>${escaped(below)}</p>${heading}`;
    return `<article id="${ids.get(entry)}">${inside}</article>`;
  }

  const days = new Set(entries.map(({ day }) => day)).size;
  const months = Map.groupBy(entries, ({ day }) => monthOf(day));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src data:; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>My days</title>
<style>${pictureColours}${style}</style>
${copyDataElement({ ...copy, entries })}
</head>
<body>
<svg class="symbols" aria-hidden="true">${[...symbols.values()].map(symbolOf).join("")}</svg>
<h1>My days</h1>
<p>${days === 1 ? "1 day" : `${days} days`}, kept on ${withYear(copy.day)}. On a new phone, “Open a copy” in My days brings them back from this file.</p>
${silence(spoken.filter(({ line }) => !sounds.has(line.spoken.clip.url)).map(({ entry }) => entry))}
${[...months].map(([month, inMonth]) => `<h2>${monthAndYear(month)}</h2>\n${inMonth.map(article).join("\n")}`).join("\n")}
</body>
</html>
`;
}

type Day = Extract<DiaryEntry, Record<"kind", "day">>;

function asked({ to, question }: Day): string {
  return question === undefined
    ? `<p>You told ${escaped(to)}:</p>`
    : `<p>${escaped(to)}: “${escaped(question)}”</p>`;
}

function ownWord({ ownWord: word, line }: Day): string {
  if (word === undefined || line === undefined) return "";
  return `<p>“${escaped(word)}” is your own word, so the voice leaves a gap there.</p>`;
}

function silence(silent: readonly DiaryEntry[]): string {
  const [newest] = silent;
  if (newest === undefined) return "";
  const what = silent.length === 1 ? "1 sentence" : `${silent.length} sentences`;
  return `<p>With every sound this file would be too large. ${what} up to ${withYear(newest.day)} ${silent.length === 1 ? "has" : "have"} none.</p>`;
}

function withYear(day: string): string {
  return `${dateAndMonth(day)} ${day.slice(0, 4)}`;
}

function syllable({ soundSpelling, tone, joinsNext }: Syllable): string {
  return `<span class="${tone}">${escaped(soundSpelling)}</span>${joinsNext ? "-" : " "}`;
}

interface PictureSymbol {
  readonly id: string;
  readonly file: string;
}

function symbolOf({ id, file }: PictureSymbol): string {
  const [, attributes, drawing] = symbolInFile.exec(file) ?? [];
  return drawing === undefined ? "" : `<symbol id="${id}"${attributes}>${drawing}</symbol>`;
}

const symbolInFile = /<symbol id="(?:picture|small)"([^>]*)>(.*?)<\/symbol>/s;

function escaped(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const { color, tone } = designTokens.light;

const style = `
:root { color-scheme: light; }
body { margin: 0 auto; max-width: 40rem; padding: 1rem 1rem 4rem; background: ${color.background}; color: ${color.foreground}; font: 1rem/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }
h1, h2 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }
h3 { margin: 0.25rem 0; font-size: 1.25rem; }
p { margin: 0.25rem 0; }
a { color: inherit; }
article { margin: 0 0 1rem; padding: 1rem; border-radius: 1.25rem; background: ${color.card}; }
article > svg { display: block; width: 9rem; height: 8rem; margin-bottom: 0.5rem; }
audio { display: block; width: 100%; max-width: 20rem; margin: 0.5rem 0; }
.symbols { position: absolute; width: 0; height: 0; }
.sounds { font-size: 1.25rem; font-weight: 600; }
${tones.map((name) => `.${name} { color: ${tone[name]}; }`).join("\n")}
`;
