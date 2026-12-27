import type { ConversationCard, StallOwnLine, StallPrice, StallTalk } from "@streetthai/content";
import { shuffled, type Random } from "../../lib/shuffled.ts";
import type { LastVisit } from "./stall-visits.ts";

/** One line of the Learner, and what the seller says to it. */
export interface StallTurn {
  readonly own: ConversationCard;
  /** What the Learner wants to do now. */
  readonly goal: string;
  /** The line and two others that people say at a stall too, in a mixed order. */
  readonly choices: readonly ConversationCard[];
  readonly answer: ConversationCard;
  /** What the Learner has to hear in the answer. The page shows its words only after the pick. */
  readonly question?: StallQuestion;
  /** What the page says about the answer once its words show. */
  readonly after?: string;
}

export interface StallQuestion {
  readonly asks: string;
  readonly options: readonly string[];
  readonly right: string;
}

/** One talk: what the Learner ordered, what it costs, how they pay, and the four turns. */
export interface StallPlan extends LastVisit {
  /** The first talk shows the prices before, and the choices at once. */
  readonly isFirst: boolean;
  readonly paysByCard: boolean;
  readonly turns: readonly [StallTurn, ...StallTurn[]];
}

export interface StallPlanOptions {
  readonly talk: StallTalk;
  /** The ids of the phrases that the Learner met. Beside the right one stand only those and the phrases of the talk itself. */
  readonly met: ReadonlySet<string>;
  /** `undefined` before the first talk. */
  readonly last: LastVisit | undefined;
  readonly random: Random;
}

/**
 * Plans a talk that differs from the last one in its drink and its price. The first seller takes only cash, as
 * many small stalls do. After that nobody can know it before they listen.
 */
export function planVisit({ talk, met, last, random }: StallPlanOptions): StallPlan {
  const { lines } = talk;
  const drink = anyOf(
    drinks.filter((one) => one !== last?.drink),
    random,
    drinks[0],
  );
  const price = anyOf(
    talk.prices.filter(({ baht }) => baht !== last?.baht),
    random,
    talk.prices[0],
  );
  const paysByCard = last !== undefined && random() < 0.5;
  const choicesFor = (own: StallOwnLine) =>
    choicesOf({
      right: lines[own],
      others: talk.others[own].filter(({ id }) => met.has(id) || isInTalk(lines, id)),
      random,
    });
  return {
    visits: (last?.visits ?? 0) + 1,
    isFirst: last === undefined,
    drink,
    baht: price.baht,
    paysByCard,
    turns: [
      {
        own: lines.toGo,
        goal: "You want to take it with you.",
        choices: choicesFor("toGo"),
        answer: lines.wait,
        after: "The seller makes your drink.",
      },
      {
        own: lines.askPrice,
        goal: "Your drink is ready. Find out the price.",
        choices: choicesFor("askPrice"),
        answer: price.card,
        question: {
          asks: "What does it cost?",
          options: talk.prices.map(inBaht),
          right: inBaht(price),
        },
      },
      {
        own: lines.askToPay,
        goal: "You would like to pay by card. Ask first.",
        choices: choicesFor("askToPay"),
        answer: paysByCard ? lines.cardIsFine : lines.onlyCash,
        question: {
          asks: "How do you pay now?",
          options: [byCard, inCash],
          right: paysByCard ? byCard : inCash,
        },
        after: paysByCard
          ? "This stall takes cards. Many small ones do not."
          : "Many small stalls take no cards, so carry some cash.",
      },
      {
        own: lines.thanks,
        goal: `You pay ${paysByCard ? "by card" : "in cash"}. Thank the seller.`,
        choices: choicesFor("thanks"),
        answer: random() < 0.5 ? lines.comeAgain : lines.thanksToo,
      },
    ],
  };
}

export function inBaht({ baht }: Pick<StallPrice, "baht">): string {
  return `${baht} baht`;
}

interface ChoicesOptions {
  readonly right: ConversationCard;
  readonly others: readonly ConversationCard[];
  readonly random: Random;
}

/**
 * The line and two others in a mixed order. Where the others allow it, the line is neither the longest nor the
 * shortest of the three alone, so that nobody finds it by its length.
 */
function choicesOf({ right, others, random }: ChoicesOptions): readonly ConversationCard[] {
  const pairs = others
    .flatMap((one, at) => others.slice(at + 1).map((other) => [one, other]))
    .filter((pair) => !pair.every(({ id }) => thanks.has(id)));
  const length = syllablesOf(right);
  const hidden = pairs.filter((pair) => {
    const lengths = pair.map(syllablesOf);
    return Math.max(...lengths) >= length && Math.min(...lengths) <= length;
  });
  const pair = anyOf(hidden.length > 0 ? hidden : pairs, random, []);
  return shuffled([right, ...pair], random);
}

function syllablesOf({ lines }: ConversationCard): number {
  return lines.male.syllables.length;
}

/** Whether the Learner knows the phrase from the talk itself, where they say it or can ask with it. */
function isInTalk(lines: StallTalk["lines"], id: string): boolean {
  return Object.values(lines).some((card) => card.id === id);
}

function anyOf<Item>(items: readonly Item[], random: Random, otherwise: Item): Item {
  return items[Math.floor(random() * items.length)] ?? otherwise;
}

/** Two of these beside each other would be the same wrong choice twice. */
const thanks: ReadonlySet<string> = new Set(["thank-you", "thank-you-so-much"]);

const drinks = ["an iced tea", "an iced coffee", "a lime juice"] as const;
const byCard = "By card";
const inCash = "In cash";
