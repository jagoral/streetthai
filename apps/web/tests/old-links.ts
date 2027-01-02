import { where } from "../src/features/three-places/where.ts";

/** An address of a phrase from before the three places, and what its page and its way back have to be. */
export interface OldLink {
  /** What stands behind `/phrases/`. */
  readonly link: string;
  /** The title of the page that opens. */
  readonly title: string;
  readonly back: string;
  readonly leadsTo: string;
  readonly isSaved?: boolean;
}

export const oldLinks: readonly OldLink[] = [
  { link: "not-spicy", title: notSpicy(), back: "Eat and drink", leadsTo: place("eat") },
  {
    link: "not-spicy?list=saved",
    title: notSpicy(),
    back: "Your lines",
    leadsTo: `${where.lines}?show=saved`,
    isSaved: true,
  },
  {
    link: "not-spicy?list=saved",
    title: notSpicy(),
    back: "Eat and drink",
    leadsTo: place("eat"),
  },
  {
    link: "not-spicy?list=words",
    title: notSpicy(),
    back: "Words",
    leadsTo: "/phrases/words",
  },
  {
    link: "not-spicy?list=phrases",
    title: notSpicy(),
    back: "Phrases",
    leadsTo: where.phrases,
  },
  {
    link: "how-much?set=numbers",
    title: "How much is this?",
    back: "Numbers",
    leadsTo: "/phrases/words/numbers",
  },
  {
    link: "how-much?set=numbers&from=topic",
    title: "How much is this?",
    back: "Numbers",
    leadsTo: "/phrases/words/numbers?from=topic",
  },
  {
    link: "how-much?set=numbers&from=phrase",
    title: "How much is this?",
    back: "Numbers",
    leadsTo: "/phrases/words/numbers?from=phrase",
  },
  {
    link: "not-spicy?set=nobodys&from=nowhere",
    title: notSpicy(),
    back: "Eat and drink",
    leadsTo: place("eat"),
  },
  {
    link: "thank-you-so-much?simple=thank-you",
    title: "Thank you so much.",
    back: "Thank you",
    leadsTo: phrase("thank-you"),
  },
  {
    link: "thank-you-so-much?set=numbers&from=topic&simple=thank-you",
    title: "Thank you so much.",
    back: "Thank you",
    leadsTo: `${phrase("thank-you")}?set=numbers&from=topic`,
  },
  {
    link: "not-spicy?simple=thank-you",
    title: notSpicy(),
    back: "Eat and drink",
    leadsTo: place("eat"),
  },
  {
    link: "not-spicy/replies",
    title: "This dish isn't spicy.",
    back: "Eat and drink",
    leadsTo: place("eat"),
  },
  {
    link: "not-spicy/replies?list=saved",
    title: "This dish isn't spicy.",
    back: "Your lines",
    leadsTo: `${where.lines}?show=saved`,
    isSaved: true,
  },
  {
    link: "not-spicy/replies?set=numbers",
    title: "This dish isn't spicy.",
    back: "Numbers",
    leadsTo: "/phrases/words/numbers",
  },
];

/** The address of a phrase in the three places. */
export function phrase(rest: string): string {
  return where.phrase.replace("$id", rest);
}

function place(id: string): string {
  return where.place.replace("$id", id);
}

function notSpicy(): string {
  return "Not spicy, please.";
}
