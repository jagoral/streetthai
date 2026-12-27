import { settledMeanings } from "./instructions.ts";

const shared = `Learners see a Thai answer word by word, with a short meaning under each word. The words are given: do not change, join or split them.
- Say what the word means in this answer, in one to three plain English words. Use a space between them.
- The meanings of the words, read one after another, lead the learner to the English of the whole answer.
- "elsewhere" is what the word means on other cards. Use the same meaning when the word has the same job here.
- The repeat sign ๆ has the meaning of the word it repeats.
${settledMeanings.replaceAll(/(?<=[\p{L}'])_(?=\p{L})/gu, " ")}`;

/** What the writer of Word Meanings for replies reads. */
export const replyWritingRules = `Give every word of these Thai answers its meaning.
${shared}

Answer with one JSON object and nothing else. It has every code below, each with one meaning for each word, in order:
{ "0123456789": ["wait", "a moment", "yes or no?"] }`;

/** What another reader checks before a meaning reaches a pack. */
export const replyCheckRules = `Somebody else wrote a short English meaning under every word of these Thai answers. Read the Thai first and decide for yourself what each word means there. Then judge the meanings strictly.
${shared}

Answer with one JSON object and nothing else. It has every code below. Write "ok" only when every meaning of that answer is right, clear for a beginner and keeps the rules. Otherwise say in plain English which word is wrong and which meaning you would give:
{ "0123456789": "ok", "9876543210": "The second word means bring here, not come." }`;
