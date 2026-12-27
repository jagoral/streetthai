import type { Clip, SpokenLine, Syllable } from "@streetthai/content";
import { tones } from "@streetthai/ui";
import type { RowCard } from "../phrases/phrase-row.tsx";

/**
 * The cards of a Topic as its page hands them to the app. A page writes the name of every field again for
 * each syllable, in both voices, so the cards would be a quarter of the page. Here they are lists without
 * names, and the syllables of a line are one text: `fmâi lpèt hkráp`, each after the first letter of its
 * tone, with a hyphen where it joins the next one. A word that the Learner wrote has an `o` for its tone, and its
 * size before it.
 */
export type PackedCard = readonly [
  id: string,
  meaning: string,
  male: PackedLine,
  female: PackedLine,
];

export type PackedLine = readonly [syllables: string, clip?: PackedClip];

export type PackedClip = readonly [
  url: string,
  source: Clip["source"],
  timing?: readonly [starts: readonly number[], ends: readonly number[], length: number],
];

/** Thrown when a syllable holds the space or the hyphen that ends a syllable in a packed line. */
export class UnpackableSpellingError extends Error {
  constructor(soundSpelling: string) {
    super(`"${soundSpelling}" is one syllable, so its Sound Spelling has no space and no hyphen.`);
    this.name = "UnpackableSpellingError";
  }
}

export function packCard({ id, meaning, lines }: RowCard): PackedCard {
  return [id, meaning, packLine(lines.male), packLine(lines.female)];
}

export function unpackCard([id, meaning, male, female]: PackedCard): RowCard {
  return { id, meaning, lines: { male: unpackLine(male), female: unpackLine(female) } };
}

const packedSyllable = /(.)([^ -]+)([ -])/gu;

function packLine({ syllables, clip }: SpokenLine): PackedLine {
  const text = syllables
    .map(({ tone, soundSpelling, joinsNext, ownScale }) => {
      if (ownScale !== undefined)
        return `o${ownScale}/${encodeURIComponent(soundSpelling).replaceAll("-", "%2D")} `;
      if (/[ -]/.test(soundSpelling)) throw new UnpackableSpellingError(soundSpelling);
      return `${tone.charAt(0)}${soundSpelling}${joinsNext ? "-" : " "}`;
    })
    .join("");
  return clip === undefined ? [text] : [text, packClip(clip)];
}

function packClip({ url, source, timing }: Clip): PackedClip {
  return timing === undefined
    ? [url, source]
    : [url, source, [timing.starts, timing.ends, timing.length]];
}

function unpackLine([text, clip]: PackedLine): SpokenLine {
  const syllables = [...text.matchAll(packedSyllable)].flatMap(
    ([, initial, soundSpelling, end]): readonly Syllable[] => {
      if (initial === "o" && soundSpelling !== undefined) return [unpackOwn(soundSpelling)];
      const tone = tones.find((name) => name.charAt(0) === initial);
      return tone === undefined || soundSpelling === undefined
        ? []
        : [{ soundSpelling, tone, joinsNext: end === "-" }];
    },
  );
  return clip === undefined ? { syllables } : { syllables, clip: unpackClip(clip) };
}

function unpackOwn(packed: string): Syllable {
  const [scale, word = ""] = packed.split("/");
  const soundSpelling = decodeURIComponent(word);
  return { soundSpelling, tone: "mid", joinsNext: false, ownScale: Number(scale) };
}

function unpackClip([url, source, timing]: PackedClip): Clip {
  if (timing === undefined) return { url, source };
  const [starts, ends, length] = timing;
  return { url, source, timing: { starts, ends, length } };
}
