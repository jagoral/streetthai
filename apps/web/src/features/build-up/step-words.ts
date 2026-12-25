import {
  lineWords,
  matchWords,
  type LineWord,
  type LoadedBuildUp,
  type StepCard,
  type Syllable,
  type Voice,
} from "@streetthai/content";
import { asTitle } from "../../lib/as-title.ts";
import type { TrailStep } from "../steps/trail.ts";
import { meaningOf } from "../phrases/word-meanings.ts";

/** One word of a Build-up. It is the same word, and the same element, in every step that has it. */
export interface BuildUpWord {
  readonly id: number;
  /** The ways it is said in the steps, such as `kâ` that becomes `ká`. Nearly always one. */
  readonly forms: readonly (readonly Syllable[])[];
}

/** A word as one step says it. */
export interface StepWord extends LineWord {
  readonly meaning: string;
  readonly id: number;
  /** Which of its `forms` this step says. */
  readonly form: number;
  /** Whether the step before did not have it. */
  readonly isNew: boolean;
  /** Whether the step before said it in another form, such as `kâ` that is `ká` in a question. */
  readonly isChanged: boolean;
}

export interface FollowedStep {
  readonly meaning: string;
  readonly words: readonly StepWord[];
  /** Whether each word shows its meaning. The first step has none, because the title says it. */
  readonly hasMeanings: boolean;
}

export interface BuildUpWords {
  /** Every word of every step, in an order that no step contradicts. */
  readonly words: readonly BuildUpWord[];
  readonly steps: readonly FollowedStep[];
}

/** Follows each word of a Build-up through its steps. */
export function followWords(cards: readonly StepCard[], voice: Voice): BuildUpWords {
  const order: number[] = [];
  const forms = new Map<number, (readonly Syllable[])[]>();
  const steps: FollowedStep[] = [];
  for (const { meaning, lines } of cards) {
    const line = lines[voice];
    const said = lineWords(line);
    const before = steps.at(-1)?.words ?? [];
    let previous: number | undefined;
    const words = matchWords(before, said).map((match, index): StepWord => {
      const word = said[index] ?? noWord;
      const known = match === undefined ? undefined : before[match]?.id;
      const id = known ?? forms.size;
      if (known === undefined) {
        order.splice(previous === undefined ? 0 : order.indexOf(previous) + 1, 0, id);
      }
      previous = id;
      const form = formOf(forms, id, word.syllables);
      return {
        ...word,
        meaning: meaningOf(word),
        id,
        form,
        isNew: known === undefined,
        isChanged: match !== undefined && before[match]?.form !== form,
      };
    });
    const hasMeanings = steps.length > 0 && line.wordMeanings !== undefined;
    steps.push({ meaning, words, hasMeanings });
  }
  return { words: order.map((id) => ({ id, forms: forms.get(id) ?? [] })), steps };
}

/** A step's meaning as its title. The content writes a single word such as “can” small. */
export function stepTitle(meaning: string): string {
  return asTitle(meaning.charAt(0).toUpperCase() + meaning.slice(1));
}

/** The strokes at the top: one for each step, in the tone of its first new word. */
export function trailSteps({ steps, summary }: LoadedBuildUp, voice: Voice): readonly TrailStep[] {
  return steps.map(({ meaning }, index) => ({
    name: `Step ${index + 1}, ${stepTitle(meaning)}`,
    tone: summary.tones[voice][index] ?? "mid",
  }));
}

/** What a screen reader hears about a step: its meaning, its place, and each word. */
export function spokenStep({ steps }: BuildUpWords, index: number): string {
  const step = steps[index];
  if (step === undefined) return "";
  const words = step.words.map(({ syllables, isNew, isChanged, meaning }) => {
    const said = syllables.map(({ soundSpelling }) => soundSpelling).join("-");
    const tones = syllables.map(({ tone }) => tone).join(", ");
    const parts = [
      said,
      ...(isNew && index > 0 ? ["new"] : []),
      `${isChanged ? "now " : ""}${tones} tone${syllables.length > 1 ? "s" : ""}`,
      ...(step.hasMeanings ? [meaning] : []),
    ];
    return `${parts.join(", ")}.`;
  });
  return [asSentence(step.meaning), `Step ${index + 1} of ${steps.length}.`, ...words].join(" ");
}

const noWord: LineWord = { from: 0, syllables: [], isParticle: false };

function formOf(
  forms: Map<number, (readonly Syllable[])[]>,
  id: number,
  syllables: readonly Syllable[],
): number {
  const known = forms.get(id) ?? [];
  const key = keyOf(syllables);
  const at = known.findIndex((form) => keyOf(form) === key);
  if (at !== -1) return at;
  forms.set(id, [...known, syllables]);
  return known.length;
}

function keyOf(syllables: readonly Syllable[]): string {
  return syllables.map(({ soundSpelling, tone }) => `${soundSpelling}/${tone}`).join("-");
}

function asSentence(meaning: string): string {
  const text = stepTitle(meaning);
  return /[.?!]$/u.test(text) ? text : `${text}.`;
}
