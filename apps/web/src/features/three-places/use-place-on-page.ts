import { useRouteContext, useRouter } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useOwnHref } from "../../lib/came-from.tsx";

/** Opens the page where the Learner left it when a way back leads to it, and keeps that place. */
export function usePlaceOnPage(): void {
  const { listScroll } = useRouteContext({ from: "__root__" });
  const router = useRouter();
  const href = useOwnHref();
  useLayoutEffect(() => {
    if (router.state.location.state.isWayBack === true) listScroll.returnTo(href);
    return listScroll.follow(href);
  }, [href, listScroll, router]);
}
