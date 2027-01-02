import { useHydrated, useRouteContext } from "@tanstack/react-router";
import { Suspense, useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { silence } from "../../audio/audio-player.ts";
import { EarlyTapSound, useEarlyTap } from "../../audio/early-tap-sound.tsx";
import { useLate } from "../../lib/use-late.ts";
import { cn } from "../../lib/utils.ts";
import { useLearner } from "../learner/use-learner-voice.ts";
import { SoupsPage } from "./soups-page.tsx";
import type { VisitOpenProps } from "./visit-open.tsx";
import type { VisitStart } from "./visit-page.tsx";
import type { Soup } from "./visit-run.ts";

export interface FirstVisitStartProps {
  /** Loads everything behind the two bowls. Give it one that stays the same. */
  load: () => Promise<ComponentType<VisitOpenProps>>;
}

/**
 * The two bowls come from the server, and the visit loads behind them. Whoever has started before sees neither bowl,
 * only their own screen once it is there. When the visit cannot load, the bowls stand there, and the next tap asks for it
 * again.
 */
export function FirstVisitStart({ load }: FirstVisitStartProps) {
  const { db, audio } = useRouteContext({ from: "__root__" });
  const isHydrated = useHydrated();
  const { hasStarted } = useLearner(db);
  const [isOpen, setIsOpen] = useState<boolean>();
  const [waitsFor, setWaitsFor] = useState<Soup>();
  const start = useRef<VisitStart>(null);
  const [isSoundOff, setIsSoundOff] = useState(false);
  const [tries, setTries] = useState(1);
  const [failed, setFailed] = useState(0);
  const loadAgain = useCallback(
    () =>
      load().catch((error: unknown) => {
        setFailed(tries);
        setWaitsFor(undefined);
        throw error;
      }),
    [load, tries],
  );
  const VisitOpen = useLate(loadAgain, isHydrated);
  const hasFailed = failed === tries;
  const isOfSomebody = isHydrated && hasStarted && isOpen === undefined && !hasFailed;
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
    if (hasFailed) setTries(tries + 1);
  }

  return (
    <>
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
            isSoundOff={isSoundOff}
            waitsFor={waitsFor}
            onChoose={choose}
            onSound={() => start.current?.openSound()}
          />
        </div>
      )}
      <Suspense>
        {VisitOpen && (
          <VisitOpen onOpenChange={setIsOpen} onSoundOffChange={setIsSoundOff} start={start} />
        )}
      </Suspense>
    </>
  );
}
