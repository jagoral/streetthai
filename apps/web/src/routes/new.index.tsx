import questionFont from "@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-500-normal.woff2?url";
import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { drawnInPage } from "../features/today/first-picture.tsx";
import { knownScenes, scenes, sceneToShow } from "../features/today/first-scene.ts";
import { SceneMark, SceneShown } from "../features/today/first-marks.tsx";
import { TodayFirst, type TodayFirstProps } from "../features/today/today-first.tsx";
import { useTodayParts } from "../features/today/use-today-parts.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/")({
  head: () => ({
    ...pageTitle("Today"),
    links: [
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: questionFont,
        crossOrigin: "anonymous",
      },
    ],
  }),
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
      return sceneToShow(
        (key) => openStorage().getItem(key),
        clock.now(),
        knownScenes,
        !navigator.onLine,
      );
    } catch {
      return undefined;
    }
  });
  const [drawn] = useState(drawnInPage);
  const parts = useTodayParts(dailyTalk, content, scene ?? scenes.newHere);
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
