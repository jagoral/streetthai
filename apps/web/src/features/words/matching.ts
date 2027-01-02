import { otherWordsFor } from "./other-words.ts";
import { remembered } from "./remembered.ts";

/** What the Learner looks for, as a question to one text of the app. */
export interface Matching {
  /** Whether the text fits, or one of its extra words, which are searched and never shown. */
  fits(english: string, extra?: readonly string[]): boolean;
  /** Whether the text has what is looked for as whole words. */
  isNamed(english: string): boolean;
  /** Whether a phrase may be a result, which it may not when it would look like an answer. */
  readonly hasPhrases: boolean;
  /** Whether the text fits only in its explanation, or through another English word. */
  isAside(english: string): boolean;
  /** The lower, the better. `exact` is the best. */
  rank(english: string): number;
}

/** The rank of a meaning that is the text and nothing more. */
export const exact = -1;

/** The rank of a meaning that has the text only in its explanation. */
const onlyExplained = 6;

/** `text` as it stands, at the start of any word, or `undefined` before the second letter. */
export function matchText(text: string): Matching | undefined {
  const wanted = plain(text);
  if (wanted.length < 2) return undefined;
  const others = otherWordsFor(wanted);
  const forms = formsOf(wanted);
  const named = [...forms, ...others.flatMap(withPlurals)];
  const inFull = wanted.includes(" ") ? wordsOf(text).join(" ") : undefined;
  const begins = leastOf([wanted, ...others].map((part) => ` ${part}`));
  const wholes = leastOf(forms.filter((form) => !form.startsWith(wanted)).map(asWhole));
  const names = leastOf(named.map(asWhole));
  const fits = (english: string) => {
    const said = spaced(english);
    return (
      hasOne(said, begins) ||
      hasOne(said, wholes) ||
      (inFull !== undefined && has(fullText(english), inFull))
    );
  };
  const rank = (english: string) => {
    const said = unexplained(english);
    const isFirst = (parts: readonly string[]) =>
      parts.some((part) => plain(said).startsWith(part)) ? 0 : 1;
    if (forms.includes(plain(said)) || fullText(said) === inFull) return exact;
    if (hasWhole(said, wanted)) return isFirst([wanted]);
    if (forms.some((form) => hasWhole(said, form))) return 2 + isFirst(forms);
    if (has(said, wanted)) return 4 + isFirst([wanted]);
    return has(english, wanted) ? onlyExplained : onlyExplained + 1;
  };
  return {
    fits: (english, extra = []) =>
      fits(english) ||
      extra.some((word) => forms.includes(word) || (wanted.length >= 6 && word.startsWith(wanted))),
    isNamed: (english) => hasOne(spaced(english), names),
    hasPhrases: true,
    isAside: (english) => rank(english) >= onlyExplained,
    rank,
  };
}

/**
 * Every word of `text` that carries its meaning, in any order, as in "where is the toilet". It is for a text
 * that nothing has as it stands. No word that carries meaning is left out: a result for a part of "allergic
 * to shrimp" would look like an answer. One word alone fits no piece of an extra text: "i am cold"
 * is not "cold drink". What somebody does not want fits only behind a "no", and all else only where no "no"
 * stands before it, so that "egg no" finds no order with an egg.
 */
export function matchWords(text: string): Matching | undefined {
  const typed = wordsOf(text);
  const meant = typed.filter((word) => !smallWords.has(word));
  const hasMeaning = meant.some((word) => word !== no);
  const looked = hasMeaning ? meant : typed;
  if (looked.length === 0) return undefined;
  const whole = looked.join(" ");
  const last = typed.at(-1);
  const behind = looked.includes(no) ? looked.slice(looked.indexOf(no) + 1) : [];
  const refused = new Set(
    hasMeaning && looked.includes(no) && behind.length === 0 ? looked : behind,
  );
  const partsFor = remembered((word) =>
    leastOf([
      ...[...formsOf(word), ...otherWordsFor(word).flatMap(withPlurals)].map(asWhole),
      ...(word === last && word.length > 2 ? [` ${word}`] : []),
    ]),
  );
  const fits = (english: string, extra: readonly string[] = []) => {
    if (extra.includes(whole)) return true;
    const pieces = looked.length > 1 ? extra : extra.filter((part) => !part.includes(" "));
    const clauses = clausesOf(english);
    return looked.every((word) => {
      if (word === no) return clauses.some(({ said }) => said.includes(asWhole(no)));
      const parts = partsFor(word);
      if (refused.has(word)) return clauses.some(({ afterNo }) => hasOne(afterNo, parts));
      return (
        clauses.some(({ beforeNo }) => hasOne(beforeNo, parts)) ||
        pieces.some((piece) => hasOne(spaced(piece), parts))
      );
    });
  };
  return {
    fits,
    isNamed: (english) => fits(english),
    hasPhrases: !asksWhatIsInside.test(typed.join(" ")),
    isAside: (english) => !fits(unexplained(english)),
    rank(english) {
      const clauses = clausesOf(english);
      const missing = typed.filter((word) => {
        const parts = partsFor(word);
        return !clauses.some(({ said }) => hasOne(said, parts));
      });
      if (looked.length === 1 || !hasWhole(english, whole)) return missing.length;
      return missing.length - (plain(english).startsWith(whole) ? 0.75 : 0.5);
    },
  };
}

/** Whether the "no" stands after what it refuses, as in "pork no". "Pork, no chili" is no result for it. */
export function endsInNo(text: string): boolean {
  const typed = wordsOf(text);
  return typed.length > 1 && typed.at(-1) === no;
}

/** Whether the text asks what is there or in the food, so that a dish would look like an answer. */
export function asksAboutFood(text: string): boolean {
  const typed = wordsOf(text).join(" ");
  return [asksWhatIsInside, asksWhatIsThere, asksForAdvice].some((asks) => asks.test(typed));
}

/** A part of a sentence between its signs, in single words, with a space at both ends. */
interface Clause {
  readonly said: string;
  /** What stands before the first "no", which is all of it when it has none. */
  readonly beforeNo: string;
  readonly afterNo: string;
}

const clausesOf = remembered((english: string): readonly Clause[] =>
  english.split(/[.,!?;:()]/).map((clause) => {
    const said = ` ${wordsOf(clause).join(" ")} `;
    const [before = "", ...after] = said.split(asWhole(no));
    return { said, beforeNo: spaced(before), afterNo: spaced(after.join(" ")) };
  }),
);

/** The words of a text without short forms, so that "what's" is "what is", and every "not" is a "no". */
export const wordsOf = remembered((text: string): readonly string[] =>
  plain(text)
    .split(" ")
    .filter((word) => word !== "")
    .flatMap((word) => fullForms.get(word) ?? [word]),
);

/** Every "not", "without" and "never" in the words of a text. */
export const no = "no";

/** "Is there pork in this", "does it have egg" and "is it safe": only a person who knows the food can say. */
const asksWhatIsInside =
  /\bin (?:this|it|that|these|here)\b|\b(?:this|it|that|these|dish|food) (?:have|has|contain|contains)\b|\bsafe\b|\bwhat is in\b|\b(?:is|are) (?:this|it|that|there|these) (?:any )?(?:pork|beef|meat|chicken|eggs?|fish|shrimps?|prawns?|milk)\b/;

/** "Are there eggs" and "is there soy": the description of a dish does not name everything in it. */
const asksWhatIsThere =
  /\bdoes .+ (?:have|contain)\b|\b(?:is|are) there\b|\b(?:is|are) (?:this|it|that|these)\b/;

/** "Can I eat noodles" and "what do noodles have", which no result of a search may answer. */
const asksForAdvice =
  /(?<!\bwhere )\b(?:can|could|may|should|must) \w+ eat\b|\b(?:can|could|may|should) eat\b|\b(?:do|does) .+ have$/;

const fullForms: ReadonlyMap<string, readonly string[]> = new Map([
  ["not", [no]],
  ["without", [no]],
  ["never", [no]],
  ["dont", ["do", no]],
  ["doesnt", ["does", no]],
  ["didnt", ["did", no]],
  ["isnt", ["is", no]],
  ["arent", ["are", no]],
  ["hasnt", ["has", no]],
  ["havent", ["have", no]],
  ["cant", ["can", no]],
  ["cannot", ["can", no]],
  ["wont", ["will", no]],
  ["ll", ["will"]],
  ["im", ["i", "am"]],
  ["ive", ["i", "have"]],
  ["id", ["i", "would"]],
  ["its", ["it", "is"]],
  ["thats", ["that", "is"]],
  ["whats", ["what", "is"]],
  ["wheres", ["where", "is"]],
  ["hows", ["how", "is"]],
  ["lets", ["let", "us"]],
]);

/** Words that build a sentence around what the Learner needs, and do not say what that is. */
export const smallWords: ReadonlySet<string> = new Set(
  [
    "a an the some any of in on at to for from with by and or",
    "i you he she it we they me us my your our this that these those there here",
    "is are am was were be do does did have has had can could will would shall should may must",
    "what where when who which how much many",
    "want need like get find go look looking take bring give show make buy eat",
    "nearest closest near nearby please so very",
  ].flatMap((line) => line.split(" ")),
);

/** What a text may have, as `hasOne` asks for it. */
interface Parts {
  /** How all parts begin. Most texts of the app lack it, and then no part has to be looked for. */
  readonly start: string;
  readonly parts: readonly string[];
}

/** Whether a text with a space at both ends has one of `parts`, which begin with a space too. */
function hasOne(said: string, { start, parts }: Parts): boolean {
  if (!said.includes(start)) return false;
  for (const part of parts) if (said.includes(part)) return true;
  return false;
}

/** `parts` without those that hold another one, because a text with the longer part has the shorter one too. */
function leastOf(all: readonly string[]): Parts {
  const single = [...new Set(all)];
  const parts = single.filter(
    (part) => !single.some((other) => other !== part && part.includes(other)),
  );
  return { start: sharedStart(parts), parts };
}

function sharedStart([first = "", ...others]: readonly string[]): string {
  let { length } = first;
  while (!others.every((other) => other.startsWith(first.slice(0, length)))) length -= 1;
  return first.slice(0, length);
}

function asWhole(word: string): string {
  return ` ${word} `;
}

function has(english: string, part: string): boolean {
  return spaced(english).includes(` ${part}`);
}

function hasWhole(english: string, part: string): boolean {
  return spaced(english).includes(` ${part} `);
}

export const formsOf = remembered((wanted: string): readonly string[] =>
  [wanted, ...singlesOf(wanted)].flatMap(withPlurals),
);

/** "bag" for "bags" and "class" for "classes", from four letters, because "bus" and "gas" are no plurals. */
function singlesOf(wanted: string): readonly string[] {
  if (wanted.length < 4 || !wanted.endsWith("s")) return [];
  return [
    wanted.slice(0, -1),
    ...(/.{2}(?:s|x|z|o|ch|sh)es$/.test(wanted) ? [wanted.slice(0, -2)] : []),
    ...(wanted.endsWith("ies") ? [`${wanted.slice(0, -3)}y`] : []),
  ];
}

function withPlurals(single: string): readonly string[] {
  return [single, `${single}s`, `${single}es`, single.replace(/y$/, "ies")];
}

/** A text without its explanation in brackets. */
const unexplained = remembered((english: string) => english.replaceAll(/\(.*?\)/g, ""));

/** A text in small letters without signs, with a space at both ends. */
const spaced = remembered((english: string) => ` ${plain(english)} `);

/** A text of the app without short forms. */
const fullText = remembered((english: string) => wordsOf(english).join(" "));

/**
 * Small letters without accents, and one space for everything between them. "I'm" is "im", as people type it,
 * but "I'll" is two words, because "ill" is another one.
 */
const plain = remembered((text: string) =>
  text
    .normalize("NFD")
    .replaceAll(/['’](?=ll?\b)/gu, " ")
    .replaceAll(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim(),
);
