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
  /** What the last drink cost. */
  readonly lastBaht: number | undefined;
  /** Which of its prices the drink has this time, from 0 to 1. */
  readonly pricePick: number;
  readonly takesCards: boolean;
  readonly event: StallEventOfVisit;
  /** Where the Learner said that they come from, in the first conversation. */
  readonly country: ConversationCard | undefined;
  /** The ids of the phrases that the Learner met, and of the lines that they said here before. */
  readonly known: ReadonlySet<string>;
  /** The ids of the lines that they said here before. */
  readonly said: ReadonlySet<string>;
  /** Mixes the choices of each step in the same way each time the page asks for them. */
  readonly mix: Readonly<Record<StallStep, readonly number[]>>;
}

/**
 * What makes this visit another one. `chat`: the Learner talks with the seller in place of a wish. `sold-out`:
 * the first drink that they order is gone.
 */
export type StallEventOfVisit = "none" | "chat" | "sold-out";

/**
 * `order`: a drink. `reorder`: another one, because the first is gone. `chat`: a line of small talk, `country`
 * where the Learner comes from, and `like` that they like it here. `wish`: one more thing about the drink. `price`:
 * what it costs. `pay`: by card or in cash. `cash`: only after a seller who takes no cards. `reply`: the seller asks
 * about the wish. `thanks`: the last line.
 */
export type StallStep =
  | "order"
  | "reorder"
  | "chat"
  | "country"
  | "like"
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
    said: new Set(last?.said),
    visits,
    event: visits === 1 ? "none" : visits % 2 === 0 ? "chat" : "sold-out",
    country: talk.countries.find(({ id }) => id === countryId),
    isFirst: last === undefined,
    lastDrink: last?.drink,
    lastBaht: last?.baht,
    pricePick: random(),
    takesCards: last !== undefined && random() < 0.5,
    mix: {
      order: mixOf(),
      reorder: mixOf(),
      chat: mixOf(),
      country: mixOf(),
      like: mixOf(),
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
  const isChat = plan.event === "chat";
  /** The seller asks about the sugar right away, and after small talk they have nothing to ask. */
  const hasNoMoreQuestion = isChat || story.wish === "lessSweet";
  const afterPaying = hasNoMoreQuestion ? "thanks" : "reply";
  /** The seller says thank you only at the very end, because after it nobody expects one more question. */
  const takesMoney: StallAnswer = {
    card: lines.allRight,
    ...(hasNoMoreQuestion && { after: "The seller gives you your drink." }),
  };
  const price = priceOf(plan, story);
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
          : {
              own: drink.card,
              decides: { drink },
              answer: { card: lines.gotIt },
              next: isChat ? "chat" : "wish",
            },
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
            answer: small(lines.hotToo, "It is very hot"),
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
          answer: {
            card: lines.likesThailand,
            question: {
              asks: "What does the seller want to know?",
              options: ["What you do", "If you like Thailand", "How long you stay"],
              right: "If you like Thailand",
            },
          },
          next: "like",
        })),
      };
    }
    case "like":
      return {
        goal: "You like it here. Say so.",
        choices: mixed(["likeIt", "right"]),
        ways: [
          {
            own: lines.likeIt,
            answer: { card: lines.glad, after: "The seller is happy about that." },
            next: "price",
          },
        ],
      };
    case "wish":
      return {
        goal: "Tell the seller one more thing. You decide.",
        choices: mixed(["lessSweet", "toGo", "noBag"]),
        ways: [
          {
            own: lines.lessSweet,
            decides: { wish: "lessSweet" },
            answer: asksAbout(lines.isLessSweet, "Less sugar"),
            next: "reply",
          },
          {
            own: lines.toGo,
            decides: { wish: "toGo" },
            answer: { card: lines.fine, after: "The seller makes your drink to go." },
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
        goal: "Your drink is ready. Ask the price.",
        choices: oneOfThree(plan, "askPrice", random),
        ways: [
          {
            own: lines.askPrice,
            answer: {
              card: price.card,
              question: {
                asks: "What does it cost?",
                options: pricesToHear(plan, story, price).map(inBaht),
                right: inBaht(price),
              },
            },
            next: "pay",
          },
        ],
      };
    case "pay":
      return {
        goal: "How would you like to pay? You decide.",
        choices: mixed(["askToPay", "payCash"]),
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

/** Whether the Learner tries the line from memory first: only when they have said every line that fits here before. */
export function isTriedFromMemory({ said }: StallPlan, { ways }: StallTurn): boolean {
  return ways.every(({ own }) => said.has(own.id));
}

/**
 * What the drink of the Learner costs this time: a price that fits it, and not the one of the last talk while it has
 * another one. The first talk costs one of the prices that its first page shows.
 */
export function priceOf(plan: StallPlan, { drink }: StallStory): StallPrice {
  const { talk, lastBaht, pricePick } = plan;
  const fitting = pricesIn(plan).filter(({ baht }) => drink?.baht.includes(baht));
  const others = fitting.filter(({ baht }) => baht !== lastBaht);
  return anyOf(others.length > 0 ? others : fitting, () => pricePick, talk.prices[0]);
}

/** The prices that the first page of the first talk shows. A low phone has room for three. */
export function pricesBefore({ prices }: StallTalk): readonly StallPrice[] {
  return prices.slice(0, 3);
}

/** What a drink can cost in this talk. */
function pricesIn({ talk, isFirst }: StallPlan): readonly StallPrice[] {
  return isFirst ? pricesBefore(talk) : talk.prices;
}

/**
 * The prices to choose from, from low to high: what this drink can cost, and then the nearest ones of the stall, so
 * that the picture of the drink tells as little as it can.
 */
function pricesToHear(
  plan: StallPlan,
  { drink }: StallStory,
  price: StallPrice,
): readonly StallPrice[] {
  const prices = pricesIn(plan);
  const distance = (one: StallPrice) =>
    Math.abs(one.baht - price.baht) + (drink?.baht.includes(one.baht) ? 0 : 1000);
  const three = prices.toSorted((one, other) => distance(one) - distance(other)).slice(0, 3);
  return prices.filter((one) => three.includes(one));
}

/** Whether the Learner says the line without finding it first: "Thank you." is too short to look for once they know it. */
export function isSaidAtOnce(plan: StallPlan, step: StallStep, turn: StallTurn): boolean {
  return step === "thanks" && isTriedFromMemory(plan, turn);
}

export function inBaht({ baht }: Pick<StallPrice, "baht">): string {
  return `${baht} baht`;
}

/** What the seller asks follows from what the Learner wished for: about the sugar right away, and about the rest at the end. */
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
        goal: "That is what you asked for. Say so.",
        choices: mixed(["right", "notRight", "no"]),
        ways: [
          {
            own: lines.right,
            answer: { card: lines.gotIt, after: "The seller makes your drink with less sugar." },
            next: "price",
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
        choices: mixed(["yes", "noBag", "notRight"]),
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
          choices: mixed(["yes", "noBag", "notRight"]),
          ways: [{ own: lines.noBag, answer: { card: lines.allRight }, next: "thanks" }],
        };
      return {
        opens: {
          ...asksAbout(lines.wantsReceipt, "A receipt"),
          after: "No bag, as you said.",
        },
        goal: "Do you want a receipt? You decide.",
        choices: mixed(["yes", "no", "notRight"]),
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
