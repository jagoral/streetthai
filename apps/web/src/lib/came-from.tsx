import {
  useHydrated,
  useMatch,
  useRouter,
  type AnyRouter,
  type LinkProps,
} from "@tanstack/react-router";
import { useMemo } from "react";

/** The page that opened another one, for the way back to it. */
export interface CameFrom {
  /** What the way back says, such as "My days". */
  readonly name: string;
  /** Its address, with the search. */
  readonly href: string;
}

/** Where the way back of a page leads, and what it says. */
export interface WayBack {
  readonly name: string;
  readonly link: LinkProps;
}

/**
 * The page of the three places that led here, or `undefined` when none did. It is known again after a way back from a
 * deeper page, until the Learner opens Phrases of today. The server cannot know it, so the first render says nothing.
 */
export function useCameFrom(): CameFrom | undefined {
  const places = placesBehind(useRouter());
  const path = useMatch({ strict: false, select: ({ pathname }) => trimmed(pathname) });
  return useHydrated() ? places.get(path) : undefined;
}

/** The page of the three places that the Learner left last, until they open Phrases of today. */
export function useLastPlace(): CameFrom | undefined {
  const places = placesBehind(useRouter());
  const own = useCameFrom();
  const isHydrated = useHydrated();
  return own ?? (isHydrated ? [...places.values()].at(-1) : undefined);
}

/**
 * Where the way back of this page leads: to the page of the three places that led here, otherwise as `usual` says. A
 * page that leads to Phrases of today leads to the last of the three places instead, when the Learner came from there.
 */
export function useWayBack(usual: WayBack): WayBack {
  const own = useCameFrom();
  const last = useLastPlace();
  const from = own ?? (usual.link.to === "/phrases" ? last : undefined);
  return from === undefined ? usual : wayTo(from);
}

/** The way back to one of the three places, which opens where the Learner left it. */
export function wayTo({ name, href }: CameFrom): WayBack {
  const [path, query] = href.split("?");
  return {
    name,
    link: {
      // SAFETY: `useHere` read it from a page of this router.
      to: path as NonNullable<LinkProps["to"]>,
      search: Object.fromEntries(new URLSearchParams(query)),
      state: { isWayBack: true },
      resetScroll: false,
    },
  };
}

export interface FromHere {
  readonly cameFrom: CameFrom;
}

/** The `state` of a link that leads away from this page, which is called `name`, so that the way back leads here. */
export function useHere(name: string): FromHere {
  const href = useOwnHref();
  return useMemo(() => ({ cameFrom: { name, href } }), [name, href]);
}

/** The address of the page that calls it. It stays the same while the Learner leaves, unlike that of the router. */
export function useOwnHref(): string {
  const router = useRouter();
  placesBehind(router);
  return useMatch({
    strict: false,
    select: ({ pathname, search }) =>
      `${trimmed(pathname)}${router.options.stringifySearch?.(search) ?? ""}`,
  });
}

/** Forgets the three places, so that the pages of today lead back to each other again. */
export function forgetPlaces(router: AnyRouter): void {
  placesBehind(router).clear();
}

/**
 * The page of the three places that led to each path, the last one last. It listens from the first page that asks, and
 * begins with what the history of the browser still knows after the page was loaded again.
 */
function placesBehind(router: AnyRouter): Map<string, CameFrom> {
  const known = behind.get(router);
  if (known !== undefined) return known;
  const places = new Map<string, CameFrom>();
  behind.set(router, places);
  const keep = ({ pathname, state }: Destination) => {
    if (state.cameFrom === undefined) return;
    places.delete(trimmed(pathname));
    places.set(trimmed(pathname), state.cameFrom);
  };
  keep(router.state.location);
  router.subscribe("onBeforeNavigate", ({ toLocation }) => keep(toLocation));
  return places;
}

const behind = new WeakMap<AnyRouter, Map<string, CameFrom>>();

interface Destination {
  readonly pathname: string;
  readonly state: { readonly cameFrom?: CameFrom | undefined };
}

function trimmed(path: string): string {
  return path.replace(/(.)\/$/, "$1");
}

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** The page of the three places that opened this one. */
    cameFrom?: CameFrom | undefined;
    /** Whether a way back led here, so that the page opens where the Learner left it. */
    isWayBack?: boolean;
  }
}
