import type { ContentCatalog } from "@streetthai/content";
import type { PhrasePlaceId } from "@streetthai/content/phrase-places";
import type { LinkProps } from "@tanstack/react-router";
import { answersPicture, answersTitle } from "../answer-drill/answers-words.ts";
import { pricesPicture, pricesTitle } from "../price-drill/prices-words.ts";
import { stallTitle } from "../stall/stall-title.ts";

/** An exercise by ear, which has a page of its own. */
export interface Practice {
  readonly id: "stall" | "prices" | "answers";
  readonly way: LinkProps;
  readonly picture: string;
  readonly title: string;
  readonly detail: string;
  /** More words that find it. */
  readonly foundBy: readonly string[];
}

/** The exercises that this library has, in the order in which "Listen and practise" shows them. */
export function practicesOf({
  hasStallTalk,
  priceCount,
}: Pick<ContentCatalog, "hasStallTalk" | "priceCount">): readonly Practice[] {
  return practices.filter(
    ({ id }) => (id !== "stall" || hasStallTalk) && (id !== "prices" || priceCount > 0),
  );
}

/** Those that stand under "Words and practice" in a place. */
export function practicesIn(
  place: PhrasePlaceId,
  content: Parameters<typeof practicesOf>[0],
): readonly Practice[] {
  const here = practicesOf(content);
  return (inPlaces[place] ?? []).flatMap((id) => here.find((one) => one.id === id) ?? []);
}

const inPlaces: Readonly<Partial<Record<PhrasePlaceId, readonly Practice["id"][]>>> = {
  eat: ["stall", "prices"],
  buy: ["prices"],
  first: ["answers"],
};

const forAll = ["listen", "listening", "practise", "practice", "exercise"];

const practices: readonly Practice[] = [
  {
    id: "prices",
    way: { to: "/prices" },
    picture: pricesPicture,
    title: pricesTitle,
    detail: "Pick the price you hear",
    foundBy: [...forAll, "price", "cost", "money", "baht", "number"],
  },
  {
    id: "answers",
    way: { to: "/answers" },
    picture: answersPicture,
    title: answersTitle,
    detail: "Somebody answers you. What did they say?",
    foundBy: [...forAll, "answer", "reply", "understand"],
  },
  {
    id: "stall",
    way: { to: "/stall" },
    picture: "drinks",
    title: stallTitle,
    detail: "You order, the seller answers",
    foundBy: [...forAll, "price", "order", "drink", "coffee", "seller", "conversation"],
  },
];
