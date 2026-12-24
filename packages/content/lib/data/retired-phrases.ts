/**
 * Every published phrase id that a newer phrase replaced, with the id that took its place. Add a row in
 * the same change that takes a published phrase out of its pack, so that a Learner who saved it keeps it.
 */
export const retiredPhrases: ReadonlyMap<string, string> = new Map();
