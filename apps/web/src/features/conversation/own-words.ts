import {
  conversationPhrases,
  type ContentCatalog,
  type PhraseCard,
  type TopicPhrase,
} from "@streetthai/content";
import { useHydrated, useRouteContext, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { readInArea } from "../../lib/area.ts";
import type { Choices } from "./conversation-places.ts";
import { conversationKey } from "./conversation-store.ts";
import { contentWithCountry, hasNoCountryLine } from "./own-country.ts";
import { contentWithName, fitsName } from "./own-name.ts";

/** The library with the country and the name of the Learner on their cards, the same one until they change. */
export function contentWithOwnWords(
  shown: ContentCatalog,
  { country, name }: Pick<Choices, "country" | "name">,
): ContentCatalog {
  const last = named.get(shown);
  const under = contentWithCountry(withoutName(shown), country);
  if (last?.under === under && last.name === name) return shown;
  const own = contentWithName(under, name);
  if (own !== under) named.set(own, { under, name });
  return own;
}

/** The library with everything but the name of the Learner, which stays on the screen. */
export function withoutName(content: ContentCatalog): ContentCatalog {
  return named.get(content)?.under ?? content;
}

/**
 * Shows the Learner's own country and name, once this device has taken over the page and again after they chose
 * others. The page itself comes with the examples, because no server knows the choices.
 */
export function useOwnWords(): void {
  const router = useRouter();
  const { content, conversationStore } = useRouteContext({ from: "__root__" });
  const path = useRouterState({ select: ({ location }) => location.pathname });
  useEffect(() => {
    const next = contentWithOwnWords(content, conversationStore.read());
    if (next === content) return;
    const { context } = router.options;
    router.update({ ...router.options, context: { ...context, content: next } });
    void router.invalidate();
  }, [content, conversationStore, path, router]);
}

/**
 * What stands under the title of an example that the Learner has to replace themselves, or `undefined` when the card
 * says their own word, and on every other card.
 */
export function useOwnHint(): (id: string) => string | undefined {
  const { content, conversationStore } = useRouteContext({ from: "__root__" });
  const isHydrated = useHydrated();
  if (!isHydrated) return (id) => (id === myName ? nameHint : undefined);
  const { country, name } = conversationStore.read();
  return (id) => {
    if (id === myName) return fitsName(name) ? undefined : nameHint;
    if (id !== exampleCountry) return undefined;
    return hasNoCountryLine(withoutName(content), country) ? countryHint : undefined;
  };
}

/** Shows what `ownMark` hid, once the open card says the own word of the Learner, or when its page goes. */
export function useOwnMark(card: Pick<TopicPhrase, "id" | "meaning">): void {
  const { content, conversationStore } = useRouteContext({ from: "__root__" });
  useEffect(() => {
    const { phrases } = contentWithOwnWords(content, conversationStore.read());
    if (phrases.some(({ id, meaning }) => id === card.id && meaning === card.meaning)) dropMark();
  }, [card, content, conversationStore]);
  useEffect(() => dropMark, []);
}

/**
 * Marks the page of an example before it is painted when the Learner has a word of their own for it. What will
 * change stays hidden, in its place, until `useOwnMark` finds it right: on a slow line the example would stand
 * there for long.
 */
export function ownMark({ id }: Pick<PhraseCard, "id">): string | undefined {
  const sign = signs.get(id);
  return sign === undefined
    ? undefined
    : `try{if(${sign}.test(${readInArea(conversationKey)}))document.documentElement.dataset.own=""}catch(e){}`;
}

function dropMark(): void {
  delete document.documentElement.dataset["own"];
}

const { exampleCountry, myName } = conversationPhrases;
const countryHint = "Say your own country in place of the UK.";
const nameHint = "Say your own name in place of Sam.";

/** What the kept choices hold when the card of an example will change. */
const signs: ReadonlyMap<string, string> = new Map([
  [exampleCountry, String(/"country":"from-(?!uk")/)],
  [myName, String(/"name":"[^"]/)],
]);

interface NamedLibrary {
  readonly under: ContentCatalog;
  readonly name: string;
}

/** The library behind each one with a name, so that another name starts from it. */
const named = new WeakMap<ContentCatalog, NamedLibrary>();
