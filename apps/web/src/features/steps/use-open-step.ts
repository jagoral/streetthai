import { useHydrated, useLocation, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** The step that an address asks for. */
export interface OpenStep {
  readonly step: number;
  readonly isHeard: boolean;
}

export const fromTheStart: OpenStep = { step: 0, isHeard: false };

interface OpenAddress {
  readonly path: string;
  readonly at: OpenStep;
  /** Counts the times that somebody else than this page changed the step in the address. */
  readonly visit: number;
}

export interface OpenStepOptions {
  /** The address of the page, without its step. */
  path: string;
  /** Another address of the same page, which opens the last step. */
  lastPath?: string | undefined;
  steps: number;
  /** Whether the Learner heard a step before they went to another page from it. */
  wasHeard?: (step: number) => boolean;
}

export interface UsedStep {
  readonly opensAt: OpenStep | undefined;
  readonly key: string;
  /** Notes that the page itself puts this step into the address, and returns whether it has to. */
  readonly keep: (hash: string) => boolean;
}

/**
 * Reads the step from the address, and again when another page opens or somebody changes the step there.
 * A number that no step has leads to the nearest one, and `lastPath` to the last. The page stays while the
 * next one loads, and the address is already the next one's then, so only its own addresses count.
 */
export function useOpenStep({ path, lastPath, steps, wasHeard }: OpenStepOptions): UsedStep {
  const isHydrated = useHydrated();
  const { history } = useRouter();
  const ownAddress = useCallback(
    ({ pathname, hash }: Address) => {
      const asked = pathname.replace(/\/$/, "");
      const isOwn = asked === path || asked === lastPath;
      return isOwn ? `${asked}#${hash.replace(/^#/, "")}` : undefined;
    },
    [lastPath, path],
  );
  const address = useLocation({ select: ownAddress });
  const seen = useRef({ path, address });
  const kept = useRef<string | undefined>(undefined);
  const read = (visit: number): OpenAddress => ({ path, at: readStep(), visit });
  const [opened, setOpened] = useState(() => (isHydrated ? read(0) : undefined));
  const current = opened === undefined || opened.path === path ? opened : read(0);
  if (current !== opened) setOpened(current);

  function readStep(): OpenStep {
    const { hash: asked, pathname } = history.location;
    if (pathname.replace(/\/$/, "") === lastPath) return { step: steps - 1, isHeard: true };
    const step = Math.min(steps, Math.max(1, Number.parseInt(asked.slice(1), 10) || 1)) - 1;
    return { step, isHeard: wasHeard?.(step) ?? false };
  }

  useLayoutEffect(() => {
    if (opened === undefined) setOpened(read(0));
  }, [opened]);
  useEffect(() => {
    if (address === undefined) return;
    const { current: last } = seen;
    if (last.path === path && last.address === address) return;
    seen.current = { path, address };
    if (last.path === path && kept.current !== ownAddress(history.location))
      setOpened((before) => before && read(before.visit + 1));
  }, [address, history, ownAddress, path]);

  return {
    opensAt: current?.at,
    key: current === undefined ? "page" : `${path} ${current.visit}`,
    keep: useCallback(
      (hash: string) => {
        const now = ownAddress(history.location);
        if (now === undefined) return false;
        kept.current = `${path}#${hash}`;
        return kept.current !== now;
      },
      [history, ownAddress, path],
    ),
  };
}

interface Address {
  readonly pathname: string;
  readonly hash: string;
}
