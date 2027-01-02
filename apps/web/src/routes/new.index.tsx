import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { drawnInPage } from "../features/today/first-picture.tsx";
import { knownScenes, sceneToShow } from "../features/today/first-scene.ts";
import { SceneMark, SceneShown } from "../features/today/first-marks.tsx";
import { TodayFirst, type TodayFirstProps } from "../features/today/today-first.tsx";
import { useTodayParts } from "../features/today/use-today-parts.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/")({
  head: () => pageTitle("Today"),
  component: TodayRoute,
});

/** The scripts of the page are only for its HTML. The page that React draws after them has the same scene. */
function TodayRoute() {
  const early = useRef(false);
  return useHydrated() ? (
    <TodayHere early={early} />
  ) : (
    <>
      <SceneMark />
      <TodayFirst scene={undefined} early={early} isFromServer />
      <SceneShown />
    </>
  );
}

function TodayHere({ early }: Pick<TodayFirstProps, "early">) {
  const isSoundMissing = useLocation({ select: ({ state }) => state.isSoundMissing === true });
  const { openStorage, clock, dailyTalk, content } = Route.useRouteContext();
  const [scene] = useState(() => {
    try {
      return sceneToShow((key) => openStorage().getItem(key), clock.now(), knownScenes);
    } catch {
      return undefined;
    }
  });
  const [drawn] = useState(drawnInPage);
  const parts = useTodayParts(dailyTalk, content);
  return parts === undefined ? (
    <TodayFirst scene={scene} drawn={drawn} early={early} />
  ) : (
    <parts.TodayOpen
      dailyTalk={parts.dailyTalk}
      isSoundMissing={isSoundMissing}
      scene={scene}
      drawn={drawn}
      early={early}
    />
  );
}
