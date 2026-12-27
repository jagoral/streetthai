import {
  stallCountries,
  type ConversationCard,
  type StallDrink,
  type StallLineId,
  type StallOwnLine,
  type StallPrice,
  type StallTalk,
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
  readonly event: StallEventOfVisit;
  /** Whether the seller speaks of rain when the Learner speaks of the heat. */
  readonly expectsRain: boolean;
  /** Where the Learner said that they come from, in the first conversation. */
  readonly country: ConversationCard | undefined;
  /** The ids of the phrases that the Learner met, and of the lines that they said here before. */
  readonly known: ReadonlySet<string>;
  /** Mixes the choices of each step in the same way each time the page asks for them. */
  readonly mix: Readonly<Record<StallStep, readonly number[]>>;
}

/**
 * What makes this visit another one. `chat`: the Learner talks a little while the seller makes the drink. `sold-out`:
 * the first drink that they order is gone.
 */
export type StallEventOfVisit = "none" | "chat" | "sold-out";

/**
 * `order`: a drink. `reorder`: another one, because the first is gone. `chat`: a line of small talk, and `country`
 * where the Learner comes from. `wish`: one more thing about it. `price`: what it costs. `pay`: by card or in cash. `cash`: only
 * after a seller who takes no cards. `reply`: the seller asks about the wish. `thanks`: the last line.
 */
export type StallStep =
  | "order"
  | "reorder"
  | "chat"
  | "country"
  | "wish"
  | "price"
  | "pay"
  | "cash"
  | "reply"
  | "thanks";

/** What the Learner has decided so far. */
export interface StallStory {
  readonly drink?: StallDrink;
  /** The drink that was gone. */
  readonly missed?: StallDrink;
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
  /** The id of the country that the Learner chose in the first conversation. */
  readonly countryId?: string | undefined;
  readonly random: Random;
}

/** Plans a talk with another price than the last one. The first seller takes only cash, as many small stalls do. */
export function planVisit({ talk, met, last, countryId, random }: StallPlanOptions): StallPlan {
  const visits = (last?.visits ?? 0) + 1;
  const mixOf = () => Array.from({ length: 8 }, random);
  return {
    talk,
    known: new Set([...met, ...(last?.said ?? [])]),
    visits,
    event: visits === 1 ? "none" : visits % 2 === 0 ? "chat" : "sold-out",
    expectsRain: random() < 0.5,
    country: talk.countries.find(({ id }) => id === countryId),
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
      reorder: mixOf(),
      chat: mixOf(),
      country: mixOf(),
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
  /** After small talk the seller has nothing more to ask. */
  const isChat = plan.event === "chat";
  const afterPaying = isChat ? "thanks" : "reply";
  const takesMoney: StallAnswer = isChat
    ? { card: lines.allRight, after: "The seller gives you your drink." }
    : { card: lines.thanksToo };
  switch (step) {
    case "order": {
      const ways = plan.talk.drinks.map((drink): StallWay =>
        plan.event === "sold-out"
          ? {
              own: drink.card,
              decides: { missed: drink },
              answer: {
                card: lines.soldOut,
                question: { asks: "Can you have it?", options: yesOrNo, right: "No" },
              },
              next: "reorder",
            }
          : { own: drink.card, decides: { drink }, answer: { card: lines.gotIt }, next: "wish" },
      );
      return {
        goal: "What would you like to drink? You decide.",
        choices: shuffled(
          ways.map(({ own }) => own),
          random,
        ),
        ways,
      };
    }
    case "reorder": {
      const others = plan.talk.drinks.filter((drink) => drink !== story.missed);
      return {
        goal: "Order the other drink.",
        choices: shuffled(
          plan.talk.drinks.map(({ card }) => card),
          random,
        ),
        ways: others.map((drink) => ({
          own: drink.card,
          decides: { drink },
          answer: { card: lines.gotIt },
          next: "wish",
        })),
      };
    }
    case "chat":
      return {
        goal: "Talk a little while you wait. You decide.",
        choices: mixed(["isHot", "learning", "onHoliday"]),
        ways: [
          {
            own: lines.onHoliday,
            answer: {
              card: lines.whereFrom,
              question: {
                asks: "What does the seller ask about?",
                options: ["Your name", "Your country", "Your work"],
                right: "Your country",
              },
            },
            next: "country",
          },
          { own: lines.learning, answer: small(lines.youAreGood, "You are good"), next: "price" },
          {
            own: lines.isHot,
            answer: plan.expectsRain
              ? small(lines.willRain, "It will rain")
              : small(lines.hotToo, "It is very hot"),
            next: "price",
          },
        ],
      };
    case "country": {
      const cards =
        plan.country === undefined
          ? plan.talk.countries.filter(({ id }) => stallCountries.some((one) => one === id))
          : [plan.country];
      return {
        goal:
          plan.country === undefined ? "Choose a country and say it." : "Say where you come from.",
        choices: shuffled(
          plan.country === undefined ? cards : [...cards, lines.isHot, lines.learning],
          random,
        ),
        ways: cards.map((own) => ({
          own,
          answer: { card: lines.speakWell, after: "That is praise for your Thai." },
          next: "price",
        })),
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
            next: plan.event === "chat" ? "chat" : "price",
          },
          {
            own: lines.toGo,
            decides: { wish: "toGo" },
            answer: { card: lines.fine, after: "The seller makes your drink to go." },
            next: plan.event === "chat" ? "chat" : "price",
          },
          {
            own: lines.noBag,
            decides: { wish: "noBag" },
            answer: { card: lines.fine, after: "The seller makes your drink." },
            next: plan.event === "chat" ? "chat" : "price",
          },
        ],
      };
    case "price":
      return {
        goal: "Your drink is ready. Ask the price.",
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
        choices: mixed(["askToPay", "payCash", "lessSweet"]),
        ways: [
          {
            own: lines.askToPay,
            ...(plan.takesCards && { decides: { pays: "by card" as const } }),
            answer: {
              card: plan.takesCards ? lines.cardIsFine : lines.onlyCash,
              question: {
                asks: "Can you pay by card here?",
                options: yesOrNo,
                right: plan.takesCards ? "Yes" : "No",
              },
              after: plan.takesCards
                ? "This stall takes cards. Many small ones do not."
                : "Many small stalls take no cards, so carry some cash.",
            },
            next: plan.takesCards ? afterPaying : "cash",
          },
          {
            own: lines.payCash,
            decides: { pays: "in cash" },
            answer: takesMoney,
            next: afterPaying,
          },
        ],
      };
    case "cash":
      return {
        goal: "That is no problem. Say so.",
        choices: mixed(["noWorries", "askToPay", "noBag"]),
        ways: [
          {
            own: lines.noWorries,
            decides: { pays: "in cash" },
            answer: takesMoney,
            next: afterPaying,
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
            answer: { card: lines.thanksToo },
            next: undefined,
          },
        ],
      };
  }
}

/** Whether the Learner tries the line from memory first. Nobody can remember a line that they never met. */
export function isTriedFromMemory({ isFirst, known }: StallPlan, { ways }: StallTurn): boolean {
  return !isFirst && ways.some(({ own }) => known.has(own.id));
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
          ...asksAbout(lines.isLessSweet, "Less sugar"),
          after: "The seller remembers what you said.",
        },
        goal: "That is what you asked for. Say so.",
        choices: mixed(["right", "notRight", "no"]),
        ways: [
          {
            own: lines.right,
            answer: { card: lines.hereYouAre, after: "The seller gives you your drink." },
            next: "thanks",
          },
        ],
      };
    case "toGo":
      return {
        opens: {
          ...asksAbout(lines.wantsBag, "A bag"),
          after: "You said that you take it with you.",
        },
        goal: "Do you want a bag? You decide.",
        choices: mixed(["yes", "noBag", "lessSweet"]),
        ways: [
          takes,
          {
            own: lines.noBag,
            decides: { took: false },
            answer: { card: lines.allRight },
            next: "thanks",
          },
        ],
      };
    case "noBag":
      if (!plan.takesCards)
        return {
          opens: { ...asksAbout(lines.wantsBag, "A bag"), after: "The seller forgot." },
          goal: "You do not want a bag. Say it again.",
          choices: mixed(["yes", "noBag", "lessSweet"]),
          ways: [{ own: lines.noBag, answer: { card: lines.allRight }, next: "thanks" }],
        };
      return {
        opens: {
          ...asksAbout(lines.wantsReceipt, "A receipt"),
          after: "No bag, as you said.",
        },
        goal: "Do you want a receipt? You decide.",
        choices: mixed(["yes", "no", "lessSweet"]),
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

/** What the seller says to small talk, which the Learner understands by ear. */
function small(card: ConversationCard, right: string): StallAnswer {
  return {
    card,
    question: {
      asks: "What does the seller say?",
      options: ["It is very hot", "It will rain", "You are good"],
      right,
    },
  };
}

function asksAbout(card: ConversationCard, right: StallSubject): StallAnswer {
  return { card, question: { asks: "What does the seller ask about?", options: subjects, right } };
}

/**
 * The line and two others in a mixed order. Where the others allow it, the line is neither the longest nor the
 * shortest of the three alone, so that nobody finds it by its length.
 */
function oneOfThree(
  { talk, known }: StallPlan,
  own: StallOwnLine,
  random: Random,
): readonly ConversationCard[] {
  const right = talk.lines[own];
  const others = talk.others[own].filter(({ id }) => known.has(id) || isInTalk(talk.lines, id));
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

type StallSubject = "Less sugar" | "A bag" | "A receipt";
const subjects: readonly StallSubject[] = ["Less sugar", "A bag", "A receipt"];
const yesOrNo = ["Yes", "No"] as const;
