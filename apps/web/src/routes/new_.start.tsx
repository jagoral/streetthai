import { createFileRoute, ScriptOnce, useHydrated, useRouteContext } from "@tanstack/react-router";
import { Suspense, useEffect, useRef, useState } from "react";
import { silence } from "../audio/audio-player.ts";
import { EarlyTapSound, useEarlyTap } from "../audio/early-tap-sound.tsx";
import { startedKey } from "../db/learner-voice-store.ts";
import { SoupsPage } from "../features/first-visit/soups-page.tsx";
import type { VisitStart } from "../features/first-visit/visit-page.tsx";
import type { Soup } from "../features/first-visit/visit-run.ts";
import { useLearner } from "../features/learner/use-learner-voice.ts";
import { readInArea } from "../lib/area.ts";
import { pageTitle } from "../lib/page-title.ts";
import { useLate } from "../lib/use-late.ts";
import { cn } from "../lib/utils.ts";

export const Route = createFileRoute("/new_/start")({
  head: () => pageTitle("Your first talk"),
  component: StartRoute,
});

/**
 * The two bowls come from the server, and the visit loads behind them. Whoever has started before sees neither bowl,
 * only their own screen once it is there.
 */
function StartRoute() {
  const { db, audio } = useRouteContext({ from: "__root__" });
  const isHydrated = useHydrated();
  const { hasStarted } = useLearner(db);
  const [isOpen, setIsOpen] = useState<boolean>();
  const [waitsFor, setWaitsFor] = useState<Soup>();
  const start = useRef<VisitStart>(null);
  const VisitOpen = useLate(loadVisit, isHydrated);
  const isOfSomebody = isHydrated && hasStarted && isOpen === undefined;
  useEarlyTap(isHydrated ? !isOfSomebody : undefined);

  useEffect(() => {
    if (isOpen === undefined || waitsFor === undefined) return;
    if (!isOpen) start.current?.choose(waitsFor);
    setWaitsFor(undefined);
  }, [isOpen, waitsFor]);

  function choose(soup: Soup) {
    if (start.current !== null) {
      start.current.choose(soup);
      return;
    }
    audio.prepare(silence);
    setWaitsFor(soup);
  }

  return (
    <>
      {import.meta.env.SSR && <ScriptOnce>{begunMark}</ScriptOnce>}
      <EarlyTapSound />
      {isOpen !== true && (
        <div
          className={cn(
            "contents",
            isOfSomebody && "invisible",
            !isHydrated && "in-data-[begun]:invisible",
          )}
        >
          <SoupsPage
            waitsFor={waitsFor}
            onChoose={choose}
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
