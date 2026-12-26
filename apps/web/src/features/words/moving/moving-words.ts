/** The words whose picture does what the word means, each with how many steps its picture has. */
export const movingWords = {
  "word-big": 2,
} as const;

export type MovingWordId = keyof typeof movingWords;

export function isMovingWord(id: string): id is MovingWordId {
  return Object.hasOwn(movingWords, id);
}
