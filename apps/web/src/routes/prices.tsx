import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { drillPrices } from "../features/price-drill/bare-numbers.ts";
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
import { pricesSet, pricesTitle } from "../features/price-drill/prices-words.ts";
import { pageTitle } from "../lib/page-title.ts";
import { createStageMemory } from "../stage/stage-memory.ts";

export const Route = createFileRoute("/prices")({
  validateSearch: readPricesSearch,
  loader: ({ context }) => drillPrices(context.content),
  head: () => pageTitle(pricesTitle),
  component: PriceDrillPage,
});

function PriceDrillPage() {
  const prices = Route.useLoaderData();
  const { audio, content, listScroll, numbersFirst, stage } = Route.useRouteContext();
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
  const isRunning = useHydrated();
  const [untouched] = useState(createStageMemory);
  const shared = {
    prices,
    audio,
    memory: isRunning ? stage : untouched,
    random: isRunning ? random : unmixed,
    numbersFirst:
      isRunning && content.wordSets.some(({ id }) => id === pricesSet) ? numbersFirst : undefined,
  };
  const phone = <PriceDrillScreen {...shared} exit={onPhone} />;
  const desktop = <PriceDrillStage {...shared} exit={onDesktop} />;
  return isRunning ? (
    <ByWidth phone={phone} desktop={desktop} />
  ) : (
    <WithoutAmounts>
      <ByWidth phone={phone} desktop={desktop} />
    </WithoutAmounts>
  );
}

const random = () => Math.random();
const unmixed = () => 0;

interface WithoutAmountsProps {
  children: ReactNode;
}

/**
 * The page as the build writes it and the phone stores it. It cannot know the order of this run, so its amounts
 * stay hidden until the app runs and mixes them.
 */
function WithoutAmounts({ children }: WithoutAmountsProps) {
  return <div className="contents [&_[data-result]>*]:invisible">{children}</div>;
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
