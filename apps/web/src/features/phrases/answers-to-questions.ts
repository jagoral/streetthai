import type { ContentCatalog, PhraseSummary } from "@streetthai/content";
import {
  conversationOccupations,
  moreConversationOccupations,
  phraseGate,
} from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import type { Choices } from "../conversation/conversation-places.ts";

/** What the Learner can say when somebody asks them something back. */
export interface AnswerToQuestion {
  readonly phrase: PhraseSummary;
  /** Whether it depends on the person, such as the name, and the app does not know theirs. */
  readonly isExample: boolean;
  /** The job that the Learner chose and that is no phrase, but a line of the first conversation. */
  readonly job?: string;
  /** The other answer to an offer: "No, thank you." beside "Yes, please.". */
  readonly or?: AnswerToQuestion;
}

/**
 * The phrase that answers the question which somebody asks after `card`, or `undefined` for every other line and
 * where no phrase of the library is a good answer.
 */
export function answerTo(
  { phrases }: Pick<ContentCatalog, "phrases">,
  { occupation }: Pick<Choices, "occupation">,
  card: string,
  question: string,
): AnswerToQuestion | undefined {
  const found = answers.find((one) => one.card === card && one.question === question);
  if (found === undefined) return undefined;
  const own = question === "What do you do?" && isOccupation(occupation) ? occupation : undefined;
  const ownPhrase = phrases.find(({ id }) => id === own);
  const phrase = ownPhrase ?? phrases.find(({ id }) => id === found.answer);
  if (phrase === undefined) return undefined;
  const no = found.isOffer === true ? phrases.find(({ id }) => id === "no-thank-you") : undefined;
  const isTheirs = ownPhrase !== undefined || phrase.meaning !== found.meaning;
  return {
    phrase,
    isExample: found.isExample === true && !isTheirs,
    ...(own !== undefined && ownPhrase === undefined && { job: own }),
    ...(no !== undefined && { or: { phrase: no, isExample: false } }),
  };
}

/** The same, but only an answer that is open to the Learner. */
export function openAnswerTo(
  content: Pick<ContentCatalog, "phrases">,
  { access, ...choices }: Pick<Choices, "occupation"> & AnswerAccess,
  card: string,
  question: string,
): AnswerToQuestion | undefined {
  const answer = answerTo(content, choices, card, question);
  if (answer === undefined || phraseGate(answer.phrase, access) !== "open") return undefined;
  const { or, ...first } = answer;
  return or !== undefined && phraseGate(or.phrase, access) === "open" ? answer : first;
}

export interface AnswerAccess {
  readonly access: ListAccess | undefined;
}

interface KnownAnswer {
  readonly card: string;
  readonly question: string;
  /** The id of the answer, and what it means. */
  readonly answer: string;
  readonly meaning: string;
  readonly isExample?: true;
  /** Whether the question offers something, so that "No, thank you." is as good an answer. */
  readonly isOffer?: true;
}

function isOccupation(id: string | undefined): boolean {
  return [...conversationOccupations, ...moreConversationOccupations].some((one) => one === id);
}

/** The questions among the answers of the free Topics. The place of an answer on its card may change. */
export const answers: readonly KnownAnswer[] = [
  {
    card: "hello",
    question: "Hello! What's your name?",
    answer: "my-name-sam",
    meaning: "My name's Sam.",
    isExample: true,
  },
  {
    card: "my-name-sam",
    question: "Where are you from?",
    answer: "from-uk",
    meaning: "I'm from the UK.",
    isExample: true,
  },
  {
    card: "whats-your-name",
    question: "I'm Bee. And you?",
    answer: "my-name-sam",
    meaning: "My name's Sam.",
    isExample: true,
  },
  {
    card: "how-much",
    question: "Which one?",
    answer: "have-this-one",
    meaning: "I'll have this one.",
  },
  {
    card: "have-this-one",
    question: "This one, right?",
    answer: "thats-right",
    meaning: "That's right!",
  },
  {
    card: "bottle-of-water",
    question: "One bottle, right?",
    answer: "thats-right",
    meaning: "That's right!",
  },
  {
    card: "bottle-of-water",
    question: "Would you like ice with that?",
    answer: "yes-please",
    meaning: "Yes, please.",
    isOffer: true,
  },
  {
    card: "it-isnt",
    question: "Which one, then?",
    answer: "have-this-one",
    meaning: "I'll have this one.",
  },
  {
    card: "where-from",
    question: "I'm from Bangkok. And you?",
    answer: "from-uk",
    meaning: "I'm from the UK.",
    isExample: true,
  },
  {
    card: "from-uk",
    question: "What's your name?",
    answer: "my-name-sam",
    meaning: "My name's Sam.",
    isExample: true,
  },
  {
    card: "live-here",
    question: "Where are you from?",
    answer: "from-uk",
    meaning: "I'm from the UK.",
    isExample: true,
  },
  {
    card: "on-holiday",
    question: "Where are you from?",
    answer: "from-uk",
    meaning: "I'm from the UK.",
    isExample: true,
  },
  {
    card: "live-here",
    question: "Have you been here long?",
    answer: "three-days",
    meaning: "Three days.",
    isExample: true,
  },
  {
    card: "on-holiday",
    question: "How many days have you been here?",
    answer: "three-days",
    meaning: "Three days.",
    isExample: true,
  },
  {
    card: "three-days",
    question: "Do you like Thailand?",
    answer: "yes-i-like-it",
    meaning: "Yes, I like it.",
  },
  {
    card: "nice-to-meet-you",
    question: "What do you do?",
    answer: "work-online",
    meaning: "I work online.",
    isExample: true,
  },
  {
    card: "im-good",
    question: "Have you eaten yet?",
    answer: "eaten-already",
    meaning: "I've eaten already.",
  },
  {
    card: "eaten-yet",
    question: "Not yet. Have you?",
    answer: "not-yet-hungry",
    meaning: "Not yet. I'm hungry!",
  },
  {
    card: "not-yet-hungry",
    question: "What would you like?",
    answer: "have-this-one",
    meaning: "I'll have this one.",
  },
  {
    card: "table-for-two",
    question: "Two people, right?",
    answer: "thats-right",
    meaning: "That's right!",
  },
  {
    card: "delicious",
    question: "Would you like another plate?",
    answer: "yes-please",
    meaning: "Yes, please.",
    isOffer: true,
  },
  {
    card: "work-online",
    question: "What kind of work?",
    answer: "im-a-teacher",
    meaning: "I'm a teacher.",
    isExample: true,
  },
  {
    card: "im-a-teacher",
    question: "Do you teach in Thailand?",
    answer: "thats-right",
    meaning: "That's right!",
  },
  {
    card: "work-at-a-company",
    question: "What kind of work?",
    answer: "im-a-teacher",
    meaning: "I'm a teacher.",
    isExample: true,
  },
  {
    card: "sorry-what",
    question: "What's your name?",
    answer: "my-name-sam",
    meaning: "My name's Sam.",
    isExample: true,
  },
  {
    card: "eat-here",
    question: "What would you like?",
    answer: "have-this-one",
    meaning: "I'll have this one.",
  },
  {
    card: "not-spicy",
    question: "No chili at all, right?",
    answer: "thats-right",
    meaning: "That's right!",
  },
  {
    card: "no-chili",
    question: "Is it okay to add pepper?",
    answer: "ok-can-do",
    meaning: "OK, no problem.",
  },
  {
    card: "takeaway",
    question: "Do you want a spoon and fork?",
    answer: "yes-please",
    meaning: "Yes, please.",
    isOffer: true,
  },
  {
    card: "no-bag",
    question: "Would you like a receipt?",
    answer: "yes-please",
    meaning: "Yes, please.",
    isOffer: true,
  },
  {
    card: "stop-here",
    question: "Is just ahead okay?",
    answer: "ok-can-do",
    meaning: "OK, no problem.",
  },
  {
    card: "out-for-walk",
    question: "Have you eaten yet?",
    answer: "eaten-already",
    meaning: "I've eaten already.",
  },
  {
    card: "im-lost",
    question: "Where do you want to go?",
    answer: "to-this-place",
    meaning: "To this place, please.",
  },
];
