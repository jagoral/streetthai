import { createFileRoute, ScriptOnce, useHydrated, useRouteContext } from "@tanstack/react-router";
import { Suspense, useRef, useState } from "react";
import { EarlyTapSound, useEarlyTap } from "../audio/early-tap-sound.tsx";
import { startedKey } from "../db/learner-voice-store.ts";
import { SoupsPage } from "../features/first-visit/soups-page.tsx";
import type { VisitStart } from "../features/first-visit/visit-page.tsx";
import { useLearner } from "../features/learner/use-learner-voice.ts";
import { readInArea } from "../lib/area.ts";
import { pageTitle } from "../lib/page-title.ts";
import { useLate } from "../lib/use-late.ts";

export const Route = createFileRoute("/new_/start")({
  head: () => pageTitle("Your first talk"),
  component: StartRoute,
});

/** The two bowls come from the server. Whoever has started before sees their own screen in their place, once it is there. */
function StartRoute() {
  const { db } = useRouteContext({ from: "__root__" });
  const isHydrated = useHydrated();
  const { hasStarted } = useLearner(db);
  const [isOpen, setIsOpen] = useState(hasStarted && isHydrated);
  const start = useRef<VisitStart>(null);
  const VisitOpen = useLate(loadVisit, isHydrated);
  return (
    <>
      {import.meta.env.SSR && <ScriptOnce>{begunMark}</ScriptOnce>}
      <EarlyTapSound />
      {!isOpen && (
        <div data-settled={isHydrated} className="in-data-[begun]:data-[settled=false]:invisible">
          <SoupsPage
            onChoose={(soup) => start.current?.choose(soup)}
            onSound={() => start.current?.openSound()}
          />
        </div>
      )}
      <Suspense>{VisitOpen && <VisitOpen onOpenChange={setIsOpen} start={start} />}</Suspense>
    </>
  );
}

const loadVisit = () =>
  import("../features/first-visit/visit-open.tsx").then(({ VisitOpen }) => VisitOpen);

const begunMark = `try{if(${readInArea(startedKey)})document.documentElement.dataset.begun=""}catch(e){}`;
