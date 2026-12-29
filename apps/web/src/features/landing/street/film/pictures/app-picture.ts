import type { Syllable } from "@streetthai/content";
import { soundWidth } from "@streetthai/ui";
import { wordsOfLine } from "../../../../../components/tone-syllables.tsx";
import type { SaidLine, StreetContent } from "../../street-content.ts";
import { forWhom, streetWords } from "../../street-words.ts";
import { dot, escaped, textAt } from "../drawing.ts";
import { drawStroke, strokesMarkup, type DrawnStroke } from "../tone-stroke.ts";

export interface AppLine {
  readonly markup: string;
  readonly strokes: readonly DrawnStroke[];
}

const rows = [
  { base: 193, strokes: 219, meanings: 321.5, who: 341, left: 24 },
  { base: 383.5, strokes: 409, meanings: 465.5, who: 485, left: 24.5 },
] as const;

const wordSize = 39.6;
const wordGap = 16.5;
const usualLetterWidth = 7.1;
const leastMeaningGap = 12;

export function drawAppLine({ syllables, wordMeanings, voice }: SaidLine): AppLine {
  const words = wordsOfLine(syllables);
  const half = Math.ceil(words.length / 2);
  const texts: string[] = [];
  const meanings: string[] = [];
  const strokes: DrawnStroke[] = [];
  for (const [rowIndex, row] of rows.entries()) {
    let x: number = row.left;
    let meaningEnd = 0;
    const inRow = rowIndex === 0 ? words.slice(0, half) : words.slice(half);
    for (const [wordIndex, word] of inRow.entries()) {
      const meaning = wordMeanings[rowIndex * half + wordIndex];
      const isPoliteWord = meaning === undefined;
      const label = meaning ?? streetWords.politeWord;
      const wordWidth = word.reduce((sum, sound) => sum + widthOf(sound), 0);
      const labelWidth = label.length * usualLetterWidth;
      x = Math.max(x, meaningEnd + leastMeaningGap + (labelWidth - wordWidth) / 2);
      const start = x;
      for (const syllable of word) {
        const width = widthOf(syllable);
        texts.push(drawSyllable(syllable, x, row.base));
        strokes.push(
          drawStroke(syllable.tone, { x, top: row.strokes, width, height: strokeHeight }),
        );
        x += width;
      }
      const middle = (start + x) / 2;
      meanings.push(textAt(middle, row.meanings, 15.5, label));
      if (isPoliteWord)
        meanings.push(textAt(middle, row.who, 15.5, forWhom[voice], `fill="${quiet}"`));
      meaningEnd = middle + labelWidth / 2;
      x += wordGap;
    }
  }
  const [first] = strokes;
  const ring = first?.pointAt(0) ?? { x: 24, y: 274.4 };
  return {
    strokes,
    markup: `<g font-family="var(--font-sound)" font-weight="600" font-size="${wordSize}">${texts.join("")}</g>
<g fill="none" stroke-linecap="round">${strokesMarkup(strokes, 12)}${dot(ring.x, ring.y, 11.8, "#f9f7f7", 'class="dring" stroke="#112d4e" stroke-width="4.6"')}<g class="dball">${dot(0, 0, 17.5, "#f9f7f7")}${dot(0, 0, 14, "#112d4e")}</g></g>
<g text-anchor="middle">${meanings.join("")}</g>`,
  };
}

const strokeHeight = 71;
const quiet = "#4a5d78";

function widthOf({ soundSpelling }: Syllable): number {
  return soundWidth(soundSpelling) * wordSize;
}

function drawSyllable({ soundSpelling, tone }: Syllable, x: number, base: number): string {
  return `<text x="${x}" y="${base}" fill="var(--tone-${tone})">${escaped(soundSpelling)}</text>`;
}

export function drawApp({ order, sure, percent }: StreetContent["lines"]): string {
  return `<rect x="-11" y="-11" width="412" height="866" rx="60" fill="#1d3350"/><path d="M341 -11A60 60 0 0 1 401 49V795A60 60 0 0 1 341 855H330A60 60 0 0 0 392 795V49A60 60 0 0 0 330 -11Z" fill="#35506f"/>
<g id="street-screen"><rect width="390" height="844" rx="49" fill="#f9f7f7"/>
<g fill="none" stroke="#112d4e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M37 20L31 26L37 32"/><path d="M305 19.5A2 2 0 0 1 307 17.5H317A2 2 0 0 1 319 19.5V33.5L312 28.5L305 33.5Z"/><path d="M132.5 26H146" stroke-width="7"/><path d="M155 23.5Q163 16 169.5 30M176 23.5Q184 16 190 29.5" stroke="#643404" stroke-width="7"/><path d="M203 30.5Q208 30 212.5 23" stroke="#a3b1cc" stroke-width="7"/></g>${dot(196.7, 28.5, 6.5, "#112d4e")}
<g fill="#112d4e"><circle cx="350.5" cy="26" r="1.9"/><circle cx="356" cy="26" r="1.9"/><circle cx="361.5" cy="26" r="1.9"/></g>
<g font-family="var(--font-interface)" fill="#112d4e">${textAt(24, 81, 16, "You say", 'font-weight="500"')}${textAt(95.5, 81, 14.5, "AI voice", `fill="${quiet}"`)}${textAt(24, 117, 28.5, withoutStop(order.meaning), 'letter-spacing="-.6"')}
<g id="street-screen-line"></g>
${replies(withoutStop(sure.meaning), percent.meaning)}
<g text-anchor="middle">${textAt(195, 633, 16, "“Just how you like it” ends here.")}${textAt(195, 655, 14.5, "Next: “Pay and go home”", `fill="${quiet}"`)}</g>
<text x="24" y="687" font-size="15" font-weight="600" font-family="var(--font-sound)">ɔ</text>${textAt(38.5, 687, 14.5, "How to read the sounds", 'font-weight="500"')}<path d="M206 677.5L210.5 682L206 686.5" fill="none" stroke="#112d4e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
${dot(54, 764, 30, "#ffffff")}${dot(336, 764, 30, "#ffffff")}<g fill="none" stroke="#112d4e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="54" cy="764" r="9"/><path d="M54 759V764.5L57.5 766.5M334 759.5L338.5 764L334 768.5"/></g>
<g text-anchor="middle" fill="${quiet}">${textAt(54, 811, 14.5, "Slower")}${textAt(336, 811, 14.5, "Next phrase")}</g>
${dot(195, 764, 46, "#112d4e")}<path class="app-play" d="M188 752.5V775.5L206.5 764Z" fill="#ffffff" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/><rect class="app-stop" x="186" y="755" width="18" height="18" rx="4" fill="#ffffff"/></g></g>`;
}

export const appTargets = {
  order: { x: 149, y: 718, width: 92, height: 92 },
  sure: { x: 12, y: 501, width: 366, height: 44 },
  percent: { x: 12, y: 549, width: 366, height: 44 },
  phrase: { x: 10, y: 92, width: 370, height: 396 },
} as const;

function replies(first: string, second: string): string {
  return `<rect class="row-lit" x="12" y="501" width="366" height="44" rx="22" fill="#dbe2ef" data-row="sure"/><rect class="row-lit" x="12" y="549" width="366" height="44" rx="22" fill="#dbe2ef" data-row="percent"/>
${drawReply("They may say", first, 531)}${drawReply("or", second, 579)}`;
}

function drawReply(intro: string, text: string, y: number): string {
  return `${textAt(24, y - 0.5, 14.5, intro, `fill="${quiet}"`)}${textAt(125, y, 16, text)}${triangle(352, y - 5.5)}`;
}

function triangle(x: number, y: number): string {
  return `<path d="M${x} ${y - 5.5}V${y + 5.5}L${x + 9.24} ${y}Z" fill="${quiet}" stroke="${quiet}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

function withoutStop(text: string): string {
  return text.replace(/\.$/, "");
}
