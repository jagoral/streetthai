import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";
import { lazy, Suspense, useRef } from "react";
import { GeckoAtFirst } from "../features/today/gecko-at-first.tsx";
import { TodayView } from "../features/today/today-view.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/")({
  head: () => pageTitle("Today"),
  component: TodayRoute,
});

function TodayRoute() {
  const isSoundMissing = useLocation({ select: ({ state }) => state.isSoundMissing === true });
  const early = useRef(false);
  const waiting = <TodayView picture={<GeckoAtFirst />} early={early} />;
  return useHydrated() ? (
    <Suspense fallback={waiting}>
      <TodayOpen isSoundMissing={isSoundMissing} early={early} />
    </Suspense>
  ) : (
    waiting
  );
}

const TodayOpen = lazy(async () => ({
  default: (await import("../features/today/today-open.tsx")).TodayOpen,
}));
