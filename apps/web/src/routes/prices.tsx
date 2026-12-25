import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { PriceDrillScreen } from "../features/price-drill/price-drill-screen.tsx";
import { PriceDrillStage } from "../features/price-drill/price-drill-stage.tsx";
import { readPricesSearch } from "../features/price-drill/prices-search.parse.ts";
import {
  pricesBack,
  type PricesExit,
  type PricesSearch,
} from "../features/price-drill/prices-search.ts";
import { phrasesOf } from "../features/topics/topic-words.ts";
import { wordsOf } from "../features/words/set-words.ts";
import { ByWidth } from "../stage/by-width.tsx";
import { pricesTitle } from "../features/price-drill/prices-words.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/prices")({
  validateSearch: readPricesSearch,
  loader: ({ context }) => context.content.listPrices(),
  head: () => pageTitle(pricesTitle),
  component: PriceDrillPage,
});

function PriceDrillPage() {
  const prices = Route.useLoaderData();
  const { audio, listScroll, stage } = Route.useRouteContext();
  const opened = useOpenedIn();
  const link = pricesBack(opened);
  const list = listOf(opened);
  const onPhone: PricesExit = { link, onLeave: () => listScroll.returnTo(list) };
  const onDesktop: PricesExit = {
    link,
    onLeave: (by) => {
      if (list === "phrases") stage.leftList = { name: "prices", by };
      else stage.backTo = list;
    },
  };
  return (
    <ByWidth
      phone={<PriceDrillScreen prices={prices} audio={audio} memory={stage} exit={onPhone} />}
      desktop={<PriceDrillStage prices={prices} audio={audio} memory={stage} exit={onDesktop} />}
    />
  );
}

/** Where the exercise was opened, as far as this build has it. The first render does not know it. */
function useOpenedIn(): PricesSearch {
  const { content } = Route.useRouteContext();
  const search = Route.useSearch();
  const hydrated = useHydrated();
  if (!hydrated) return {};
  if (content.wordSets.some(({ id }) => id === search.set)) return search;
  const topic = content.topics.find(({ id }) => id === search.topic);
  return topic === undefined ? {} : { topic: topic.id };
}

function listOf({ set, topic }: PricesSearch): string {
  if (set !== undefined) return wordsOf(set);
  return topic === undefined ? "phrases" : phrasesOf(topic);
}
