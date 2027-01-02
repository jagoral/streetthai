import {
  useHydrated,
  useLocation,
  useMatch,
  useRouter,
  type AnyRouter,
  type LinkProps,
} from "@tanstack/react-router";
import { useMemo, useState } from "react";

/** The page that opened another one, for the way back to it. */
export interface CameFrom {
  /** What the way back says, such as "My days". */
  readonly name: string;
  /** Its address, with the search and what stands behind the `#`. */
  readonly href: string;
}

/** Where the way back of a page leads, and what it says. */
export interface WayBack {
  readonly name: string;
  readonly link: LinkProps;
}

/**
 * The page of the three places that led here, or `undefined` when none did. It is known again after a way back from a
 * deeper page. The server cannot know it, so the first render says nothing.
 */
export function useCameFrom(): CameFrom | undefined {
  const places = placesBehind(useRouter());
  const path = useMatch({ strict: false, select: ({ pathname }) => trimmed(pathname) });
  return useHydrated() ? places.get(path) : undefined;
}

/** The page of the three places that the Learner left last. */
export function useLastPlace(): CameFrom | undefined {
  const places = placesBehind(useRouter());
  const own = useCameFrom();
  const isHydrated = useHydrated();
  return own ?? (isHydrated ? [...places.values()].at(-1) : undefined);
}

/** Where the way back of this page leads: to the page of the three places that led here, otherwise as `usual` says. */
export function useWayBack(usual: WayBack): WayBack {
  const from = useCameFrom();
  return from === undefined ? usual : wayTo(from);
}

/** The way back to one of the three places, which opens where the Learner left it. */
export function wayTo({ name, href }: CameFrom): WayBack {
  const [address = "", hash] = href.split("#");
  const [path, query] = address.split("?");
  return {
    name,
    link: {
      // SAFETY: only a page of this router writes an address into `cameFrom`, and its path comes out as it went in.
      to: path as NonNullable<LinkProps["to"]>,
      search: Object.fromEntries(new URLSearchParams(query)),
      ...(hash !== undefined && { hash, hashScrollIntoView: false }),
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
  const hash = useOwnHash();
  const address = useMatch({
    strict: false,
    select: ({ pathname, search }) =>
      `${trimmed(pathname)}${router.options.stringifySearch?.(search) ?? ""}`,
  });
  return hash === "" ? address : `${address}#${hash}`;
}

/**
 * What stands behind the `#` in the address of the page that calls it, which no browser sends to a server. It stays the
 * same while the Learner leaves. The first render says nothing, as the one on the server.
 */
export function useOwnHash(): string {
  const path = useMatch({ strict: false, select: ({ pathname }) => trimmed(pathname) });
  const now = useLocation({
    select: ({ pathname, hash }) => (trimmed(pathname) === path ? hash : undefined),
  });
  const [last, setLast] = useState(now ?? "");
  if (now !== undefined && now !== last) setLast(now);
  return useHydrated() ? (now ?? last) : "";
}

function placesBehind(router: AnyRouter): Map<string, CameFrom> {
  const known = behind.get(router);
  if (known !== undefined) return known;
  const places = new Map<string, CameFrom>();
  behind.set(router, places);
  const keep = ({ pathname, search, state }: Destination) => {
    const saysWhereFrom = state.isWayBack !== true && listsInAddress.some((name) => name in search);
    if (state.cameFrom === undefined && !saysWhereFrom) return;
    places.delete(trimmed(pathname));
    if (state.cameFrom === undefined) return;
    places.set(trimmed(pathname), state.cameFrom);
  };
  keep(router.state.location);
  router.subscribe("onBeforeNavigate", ({ toLocation }) => keep(toLocation));
  return places;
}

/** What an address says about the list that led to it. It counts for more than an earlier visit of the same page. */
const listsInAddress = ["list", "set", "simple"];
const behind = new WeakMap<AnyRouter, Map<string, CameFrom>>();

interface Destination {
  readonly pathname: string;
  readonly search: object;
  readonly state: { readonly cameFrom?: CameFrom | undefined; readonly isWayBack?: boolean };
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
    /** Whether the key of the search led here, so that its field takes the focus. */
    opensSearch?: boolean;
  }
}
