import {
  conversationPhrases,
  lineWords,
  type ContentCatalog,
  type PhraseLine,
  type Syllable,
  type TopicPhrase,
} from "@streetthai/content";
import { learnSoundWidth } from "@streetthai/ui";
import { withQuietPart } from "../../audio/quiet-part.ts";
import { withOwnCards } from "./own-card.ts";

/** How wide a word is in the type of the interface, in em. */
export type NameRuler = (name: string) => number;

/**
 * The library for a Learner who wrote their name in the first conversation: the card "My name's Sam." says theirs,
 * exactly as they wrote it. The app makes no Thai letters, Sound Spelling, tone line or sound for a name, so Play
 * is silent at its place, and the card has no Thai to show. "That's right!" asks for the same name. A name that is
 * too long for the line, and no name, leave the library as it is.
 */
export function contentWithName(
  content: ContentCatalog,
  written: string,
  ruler: NameRuler = widthInBrowser,
): ContentCatalog {
  const name = written.trim();
  const ownScale = scaleOf(name, ruler);
  const topicId = content.phrases.find(({ id }) => id === myName)?.topicId;
  if (ownScale === undefined || topicId === undefined) return content;
  const own: Syllable = { soundSpelling: name, tone: "mid", joinsNext: false, ownScale };
  const meaning = `My name's ${name}.`;
  return withOwnCards(
    content,
    topicId,
    new Map([
      [
        myName,
        {
          meaning,
          change: (card) => ({
            ...card,
            meaning,
            tip: withoutSentence(card.tip, exampleOf(card)?.said),
            lines: {
              male: withName(card.lines.male, own),
              female: withName(card.lines.female, own),
            },
          }),
        },
      ],
      [
        "thats-right",
        {
          change(card, { phrases }) {
            const example = phrases.find(({ id }) => id === myName);
            const { said, meaning: sam } = (example && exampleOf(example)) ?? {};
            if (card.cue === undefined || said === undefined || sam === undefined) return card;
            const parts = card.cue.split(new RegExp(`${said}|\\b${sam}\\b`, "u"));
            return { ...card, cue: parts.join(name) };
          },
        },
      ],
    ]),
  );
}

/** Whether the card "My name's Sam." can say this name. */
export function fitsName(written: string, ruler: NameRuler = widthInBrowser): boolean {
  return scaleOf(written.trim(), ruler) !== undefined;
}

/** How large a word that the Learner wrote stands beside Sound Spelling, in em of the line. */
export const usualScale = 0.8;

const { myName } = conversationPhrases;

/** The most that a name takes of a line, in em of the line. */
const widest = 6;

const smallestScale = 0.55;

/** How large the name stands in the line, or `undefined` when there is none or it would be too small to read. */
function scaleOf(name: string, ruler: NameRuler): number | undefined {
  if (name === "") return undefined;
  const width = ruler(name);
  const scale = Math.min(usualScale, widest / width);
  if (scale < smallestScale) return undefined;
  learnSoundWidth(name, width * scale);
  return scale;
}

/** The word that the name replaces. */
function exampleOf({ lines }: Pick<TopicPhrase, "lines">) {
  const word = lineWords(lines.male)[nameAt];
  const said = word?.syllables.map(({ soundSpelling }) => soundSpelling).join("-");
  return said === undefined || word?.meaning === undefined
    ? undefined
    : { said, meaning: word.meaning };
}

function withName(line: PhraseLine, own: Syllable): PhraseLine {
  const word = lineWords(line)[nameAt];
  if (word === undefined) return line;
  const { from, syllables } = word;
  const { clip } = line;
  const { starts = [], ends = [] } = clip?.timing ?? {};
  const [before, example, end] = [ends[from - 1], starts[from], starts[from + syllables.length]];
  const { clip: _clip, ...silent } = line;
  return {
    ...silent,
    thai: "",
    syllables: line.syllables.toSpliced(from, syllables.length, own),
    ...(line.wordMeanings && { wordMeanings: line.wordMeanings.with(nameAt, "your name") }),
    ...(clip !== undefined &&
      before !== undefined &&
      example !== undefined &&
      end !== undefined && {
        clip: {
          ...clip,
          url: withQuietPart(clip.url, { from: Math.min(before, example - hiss), to: end }),
        },
      }),
  };
}

const nameAt = 1;

/** The "s" of the example sounds this long, in seconds, before the measured start of its word. */
const hiss = 0.06;

/** A tip without the sentence that is about the example. */
function withoutSentence(tip: string, about: string | undefined): string {
  if (about === undefined) return tip;
  const sentences = tip.split(/(?<=[.!?]) /u);
  return sentences.filter((sentence) => !sentence.includes(about)).join(" ") || tip;
}

function widthInBrowser(name: string): number {
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) return Number.POSITIVE_INFINITY;
  context.font = `500 100px ${getComputedStyle(document.body).fontFamily}`;
  return (context.measureText(name).width / 100) * slack;
}

/** The font of the app may come a moment after the name was measured. */
const slack = 1.03;
