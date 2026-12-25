/** What the blind reviewer reads first, with the Thai and nothing about its intent. */
export const translateRules = `Translate this Thai into plain English, as a Bangkok local would understand it when it is said aloud. Do not guess what it was meant to say. If it is odd or unclear, say so in the translation.

Answer with one JSON object and nothing else:
{ "line": "...", "replies": ["..."] }
"replies" has one translation per reply below, or is [].`;

/** What the reviewer reads once its own translation is on the desk. */
export const reviewRules = `You translated this Thai without knowing its intent. Now judge the card. Score each point 0 (wrong), 1 (acceptable) or 2 (good):

1. meaning: your own translation matches what the learner wants to say.
2. naturalness: a Bangkok local would say it aloud.
3. wordOrder: no English word order and no needless pronoun.
4. register: it fits the person and the place. Imagine the listener, such as a stall owner, a taxi driver or an older neighbour: with its polite particle, the line does not sound like an order or a complaint.
5. brevity: it is the shortest line that a Bangkok local would say here and that the listener finds respectful. Score 1 when a shorter respectful line is common, and 0 when the line is twice as long as it needs to be. When the card is the longer or more polite version of another line, judge whether it adds only what that needs.
6. replies: each reply answers this line, and two replies differ. Score 2 when there are none.
7. consistency: the card's meaning, tip, Word Meanings and Thai agree with one another.

Any 0, or fewer than 12 of 14 points, fails the card. Do not soften a score because the card looks finished. List what is wrong in plain English, so that a writer who sees only your problems can write a better line. Do not write Thai in "problems". Give the line you would say yourself in "better", or null when you would say this one.

Answer with one JSON object and nothing else:
{ "scores": { "meaning": 2, "naturalness": 2, "wordOrder": 2, "register": 2, "brevity": 2, "replies": 2, "consistency": 2 }, "problems": [], "better": null }`;
