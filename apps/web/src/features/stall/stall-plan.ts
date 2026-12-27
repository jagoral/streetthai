import type {
  ConversationCard,
  StallDrink,
  StallLineId,
  StallOwnLine,
  StallPrice,
  StallTalk,
} from "@streetthai/content";
import { shuffled, type Random } from "../../lib/shuffled.ts";
import type { LastVisit } from "./stall-visits.ts";

/** What nobody can know before they listen, and what the Learner knows. The rest of the talk follows from what they say. */
export interface StallPlan {
  readonly talk: StallTalk;
  readonly visits: number;
  /** The first talk shows the prices before, and the choices at once. */
  readonly isFirst: boolean;
  /** The last drink with its article, such as "a Thai iced tea". `undefined` in the first talk. */
  readonly lastDrink: string | undefined;
  readonly price: StallPrice;
  readonly takesCards: boolean;
  /** The ids of the phrases that the Learner met. */
  readonly met: ReadonlySet<string>;
  /** Mixes the choices of each step in the same way each time the page asks for them. */
  readonly mix: Readonly<Record<StallStep, readonly number[]>>;
}

/**
 * `order`: a drink. `wish`: one more thing about it. `price`: what it costs. `pay`: by card or in cash. `cash`: only
 * after a seller who takes no cards. `reply`: the seller asks about the wish. `thanks`: the last line.
 */
export type StallStep = "order" | "wish" | "price" | "pay" | "cash" | "reply" | "thanks";

/** What the Learner has decided so far. */
export interface StallStory {
  readonly drink?: StallDrink;
  readonly wish?: StallWish;
  readonly pays?: "by card" | "in cash";
  /** Whether they took what the seller offered at the end. */
  readonly took?: boolean;
}

export type StallWish = "lessSweet" | "toGo" | "noBag";

/** One line of the Learner: what it is for, and the phrases that can say it. */
export interface StallTurn {
  /** What the Learner wants to do now. */
  readonly goal: string;
  readonly choices: readonly ConversationCard[];
  /** The phrases that fit now. With more than one the Learner decides, and the talk goes on differently. */
  readonly ways: readonly StallWay[];
  /** What the seller asks before the Learner says anything. */
  readonly opens?: StallAnswer;
}

export interface StallWay {
  readonly own: ConversationCard;
  readonly decides?: Partial<StallStory>;
  readonly answer: StallAnswer;
  /** `undefined` after the last line. */
  readonly next: StallStep | undefined;
}

/** What the seller says. */
export interface StallAnswer {
  readonly card: ConversationCard;
  /** What the Learner has to hear in it. The page shows its words only after the pick. */
  readonly question?: StallQuestion;
  /** What the page says about it once its words show. */
  readonly after?: string;
}

export interface StallQuestion {
  readonly asks: string;
  readonly options: readonly string[];
  readonly right: string;
}

export interface StallPlanOptions {
  readonly talk: StallTalk;
  /** The ids of the phrases that the Learner met. */
  readonly met: ReadonlySet<string>;
  /** `undefined` before the first talk. */
  readonly last: LastVisit | undefined;
  readonly random: Random;
}

/** Plans a talk with another price than the last one. The first seller takes only cash, as many small stalls do. */
export function planVisit({ talk, met, last, random }: StallPlanOptions): StallPlan {
  const mixOf = () => Array.from({ length: 8 }, random);
  return {
    talk,
    met,
    visits: (last?.visits ?? 0) + 1,
    isFirst: last === undefined,
    lastDrink: last?.drink,
    price: anyOf(
      talk.prices.filter(({ baht }) => baht !== last?.baht),
      random,
      talk.prices[0],
    ),
    takesCards: last !== undefined && random() < 0.5,
    mix: {
      order: mixOf(),
      wish: mixOf(),
      price: mixOf(),
      pay: mixOf(),
      cash: mixOf(),
      reply: mixOf(),
      thanks: mixOf(),
    },
  };
}

/** What stands on the page of a step, after what the Learner has decided before it. */
export function turnAt(plan: StallPlan, step: StallStep, story: StallStory): StallTurn {
  const { lines } = plan.talk;
  const random = inTurn(plan.mix[step]);
  const mixed = (ids: readonly StallLineId[]) =>
    shuffled(
      ids.map((id) => lines[id]),
      random,
    );
  switch (step) {
    case "order": {
      const ways = plan.talk.drinks.map((drink) => ({
        own: drink.card,
        decides: { drink },
        answer: { card: lines.gotIt },
        next: "wish" as const,
      }));
      return {
        goal: "What would you like to drink? You decide.",
        choices: shuffled(
          ways.map(({ own }) => own),
          random,
        ),
        ways,
      };
    }
    case "wish":
      return {
        goal: "Tell the seller one more thing. You decide.",
        choices: mixed(["lessSweet", "toGo", "noBag"]),
        ways: [
          {
            own: lines.lessSweet,
            decides: { wish: "lessSweet" },
            answer: { card: lines.gotIt, after: "The seller makes your drink with less sugar." },
            next: "price",
          },
          {
            own: lines.toGo,
            decides: { wish: "toGo" },
            answer: { card: lines.oneMoment, after: "The seller makes your drink to go." },
            next: "price",
          },
          {
            own: lines.noBag,
            decides: { wish: "noBag" },
            answer: { card: lines.fine, after: "The seller makes your drink." },
            next: "price",
          },
        ],
      };
    case "price":
      return {
        goal: "Your drink is ready. Find out the price.",
        choices: oneOfThree(plan, "askPrice", random),
        ways: [
          {
            own: lines.askPrice,
            answer: {
              card: plan.price.card,
              question: {
                asks: "What does it cost?",
                options: plan.talk.prices.map(inBaht),
                right: inBaht(plan.price),
              },
            },
            next: "pay",
          },
        ],
      };
    case "pay":
      return {
        goal: "How would you like to pay? You decide.",
        choices: mixed(["askToPay", "payCash", "thanks"]),
        ways: [
          {
            own: lines.askToPay,
            ...(plan.takesCards && { decides: { pays: "by card" as const } }),
            answer: {
              card: plan.takesCards ? lines.cardIsFine : lines.onlyCash,
              question: {
                asks: "Can you pay by card here?",
                options: ["Yes", "No"],
                right: plan.takesCards ? "Yes" : "No",
              },
              after: plan.takesCards
                ? "This stall takes cards. Many small ones do not."
                : "Many small stalls take no cards, so carry some cash.",
            },
            next: plan.takesCards ? "reply" : "cash",
          },
          {
            own: lines.payCash,
            decides: { pays: "in cash" },
            answer: { card: lines.thanksToo },
            next: "reply",
          },
        ],
      };
    case "cash":
      return {
        goal: "Then tell the seller how you pay.",
        choices: mixed(["askToPay", "payCash", "noBag"]),
        ways: [
          {
            own: lines.payCash,
            decides: { pays: "in cash" },
            answer: { card: lines.thanksToo },
            next: "reply",
          },
        ],
      };
    case "reply":
      return replyTo(plan, story.wish ?? "toGo", mixed);
    case "thanks":
      return {
        goal: "You have your drink. Thank the seller.",
        choices: oneOfThree(plan, "thanks", random),
        ways: [
          {
            own: lines.thanks,
            answer: { card: lines.comeAgain },
            next: undefined,
          },
        ],
      };
  }
}

export function inBaht({ baht }: Pick<StallPrice, "baht">): string {
  return `${baht} baht`;
}

/** What the seller asks at the end follows from what the Learner wished for at the beginning. */
function replyTo(
  plan: StallPlan,
  wish: StallWish,
  mixed: (ids: readonly StallLineId[]) => readonly ConversationCard[],
): StallTurn {
  const { lines } = plan.talk;
  const takes: StallWay = {
    own: lines.yes,
    decides: { took: true },
    answer: { card: lines.sure },
    next: "thanks",
  };
  switch (wish) {
    case "lessSweet":
      return {
        opens: {
          ...asksAbout(plan, lines.isLessSweet, "Less sugar"),
          after: "The seller remembers what you said.",
        },
        goal: "That is what you asked for. Say so.",
        choices: mixed(["right", "notRight", "no"]),
        ways: [
          {
            own: lines.right,
            answer: { card: lines.allRight, after: "The seller gives you your drink." },
            next: "thanks",
          },
        ],
      };
    case "toGo":
      return {
        opens: {
          ...asksAbout(plan, lines.wantsBag, "A bag"),
          after: "You said that you take it with you.",
        },
        goal: "Do you want a bag? You decide.",
        choices: mixed(["yes", "noBag", "right"]),
        ways: [
          takes,
          {
            own: lines.noBag,
            decides: { took: false },
            answer: { card: lines.fine },
            next: "thanks",
          },
        ],
      };
    case "noBag":
      if (!plan.takesCards)
        return {
          opens: {
            ...asksAbout(plan, lines.isThisOne, "Which drink"),
            after: "Without a bag, your drink stands beside the others.",
          },
          goal: "The seller points at your drink. Say that it is yours.",
          choices: mixed(["right", "notRight", "no"]),
          ways: [
            {
              own: lines.right,
              answer: { card: lines.allRight, after: "The seller gives you your drink." },
              next: "thanks",
            },
          ],
        };
      return {
        opens: {
          ...asksAbout(plan, lines.wantsReceipt, "A receipt"),
          after: "No bag, as you said.",
        },
        goal: "Do you want a receipt? You decide.",
        choices: mixed(["yes", "no", "right"]),
        ways: [
          takes,
          {
            own: lines.no,
            decides: { took: false },
            answer: { card: lines.allRight },
            next: "thanks",
          },
        ],
      };
  }
}

/** A stall that takes only cash gives no receipts, so it never asks about one. */
function asksAbout(
  { takesCards }: StallPlan,
  card: ConversationCard,
  right: StallSubject,
): StallAnswer {
  const options: readonly StallSubject[] = [
    "Less sugar",
    "A bag",
    takesCards ? "A receipt" : "Which drink",
  ];
  return { card, question: { asks: "What does the seller ask about?", options, right } };
}

/**
 * The line and two others in a mixed order. Where the others allow it, the line is neither the longest nor the
 * shortest of the three alone, so that nobody finds it by its length.
 */
function oneOfThree(
  { talk, met }: StallPlan,
  own: StallOwnLine,
  random: Random,
): readonly ConversationCard[] {
  const right = talk.lines[own];
  const others = talk.others[own].filter(({ id }) => met.has(id) || isInTalk(talk.lines, id));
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

/** The kept numbers, one after the other. */
function inTurn(numbers: readonly number[]): Random {
  let at = 0;
  return () => numbers[at++ % numbers.length] ?? 0;
}

/** Two of these beside each other would be the same wrong choice twice. */
const thanks: ReadonlySet<string> = new Set(["thank-you", "thank-you-so-much"]);

type StallSubject = "Less sugar" | "A bag" | "A receipt" | "Which drink";
