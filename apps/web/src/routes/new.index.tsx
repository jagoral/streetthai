import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { GeckoAtFirst } from "../features/today/gecko-at-first.tsx";
import { TodayView } from "../features/today/today-view.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/")({
  head: () => pageTitle("Today"),
  component: TodayRoute,
});

function TodayRoute() {
  const isSoundMissing = useLocation({ select: ({ state }) => state.isSoundMissing === true });
  const waiting = <TodayView picture={<GeckoAtFirst />} />;
  return useHydrated() ? (
    <Suspense fallback={waiting}>
      <TodayOpen isSoundMissing={isSoundMissing} />
    </Suspense>
  ) : (
    waiting
  );
}

const TodayOpen = lazy(async () => ({
  default: (await import("../features/today/today-open.tsx")).TodayOpen,
}));
