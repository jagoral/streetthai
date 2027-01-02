import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { TodayView } from "../features/today/today-view.tsx";
import { wallAtFirst } from "../features/today/wall-at-first.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/")({
  head: () => pageTitle("Today"),
  component: TodayRoute,
});

function TodayRoute() {
  const isSoundMissing = useLocation({ select: ({ state }) => state.isSoundMissing === true });
  const waiting = <TodayView {...wallAtFirst} />;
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
