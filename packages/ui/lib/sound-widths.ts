/**
 * How wide each letter of a Sound Spelling is in Noto Sans SemiBold, in em, with its tone mark. The
 * advance widths come from the font files the app ships, so a phrase can be fitted before it is drawn.
 */
export const soundWidths: ReadonlyMap<string, number> = new Map([
  ["0", 0.572],
  ["1", 0.572],
  ["2", 0.572],
  ["3", 0.572],
  ["4", 0.572],
  ["5", 0.572],
  ["6", 0.572],
  ["7", 0.572],
  ["8", 0.572],
  ["9", 0.572],
  ["a", 0.58456],
  ["b", 0.62564],
  ["c", 0.50242],
  ["d", 0.62564],
  ["e", 0.58452],
  ["f", 0.370788],
  ["g", 0.62564],
  ["h", 0.63776],
  ["i", 0.28346],
  ["j", 0.28308],
  ["k", 0.587576],
  ["l", 0.2827],
  ["m", 0.9597],
  ["n", 0.63776],
  ["o", 0.61716],
  ["p", 0.62564],
  ["q", 0.62564],
  ["r", 0.43428],
  ["s", 0.49344],
  ["t", 0.406477],
  ["u", 0.63776],
  ["v", 0.547141],
  ["w", 0.829608],
  ["x", 0.559526],
  ["y", 0.548],
  ["z", 0.48406],
  ["ɛ", 0.527854],
  ["ɔ", 0.49976],
  ["ə", 0.58452],
  ["ʉ", 0.63776],
  ["ŋ", 0.63776],
  ["A", 0.67206],
  ["B", 0.65912],
  ["C", 0.63846],
  ["D", 0.73152],
  ["E", 0.558492],
  ["F", 0.537689],
  ["G", 0.725508],
  ["H", 0.755951],
  ["I", 0.370149],
  ["J", 0.309132],
  ["K", 0.647034],
  ["L", 0.54604],
  ["M", 0.929427],
  ["N", 0.793018],
  ["O", 0.78708],
  ["P", 0.61526],
  ["Q", 0.78708],
  ["R", 0.6429],
  ["S", 0.550246],
  ["T", 0.5693],
  ["U", 0.746574],
  ["V", 0.631149],
  ["W", 0.95305],
  ["X", 0.638061],
  ["Y", 0.60324],
  ["Z", 0.576361],
  ["/", 0.3986],
  ["?", 0.46098],
  ["!", 0.27698],
  [".", 0.27598],
  ["à", 0.58456],
  ["á", 0.58456],
  ["â", 0.58456],
  ["ǎ", 0.58456],
  ["è", 0.58452],
  ["é", 0.58452],
  ["ê", 0.58452],
  ["ě", 0.58452],
  ["ì", 0.28346],
  ["í", 0.28346],
  ["î", 0.28346],
  ["ǐ", 0.28346],
  ["ò", 0.61716],
  ["ó", 0.61716],
  ["ô", 0.61716],
  ["ǒ", 0.61716],
  ["ù", 0.63776],
  ["ú", 0.63776],
  ["û", 0.63776],
  ["ǔ", 0.63776],
  ["ɛ̀", 0.504883],
  ["ɛ́", 0.504883],
  ["ɛ̂", 0.504883],
  ["ɛ̌", 0.504883],
  ["ɔ̀", 0.556152],
  ["ɔ́", 0.556152],
  ["ɔ̂", 0.556152],
  ["ɔ̌", 0.556152],
  ["ə̀", 0.443848],
  ["ə́", 0.443848],
  ["ə̂", 0.443848],
  ["ə̌", 0.443848],
  ["ʉ̀", 0.749023],
  ["ʉ́", 0.749023],
  ["ʉ̂", 0.749023],
  ["ʉ̌", 0.749023],
]);

/** The width of a Sound Spelling syllable in em. */
export function soundWidth(soundSpelling: string): number {
  const known = measured.get(soundSpelling);
  if (known !== undefined) return known;
  const width = letters(soundSpelling).reduce(
    (total, letter) =>
      total +
      (soundWidths.get(letter) ??
        soundWidths.get(letter.normalize("NFD").charAt(0)) ??
        unknownWidth),
    0,
  );
  measured.set(soundSpelling, width);
  return width;
}

/** Tells `soundWidth` how wide a word is that is no Sound Spelling, such as a name, in em. */
export function learnSoundWidth(word: string, width: number): void {
  measured.set(word, width);
}

const measured = new Map<string, number>();

const unknownWidth = 0.58;

function letters(soundSpelling: string): readonly string[] {
  return soundSpelling.normalize("NFC").match(/\P{M}\p{M}*/gu) ?? [];
}
