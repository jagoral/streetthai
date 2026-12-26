import { stallTopic } from "@streetthai/content";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useRef } from "react";
import { backToTry } from "../../lib/try-page.ts";

/**
 * The way out of the talk at the drinks stall: back to where it was opened, or to "First days" when its
 * address was opened directly. It works once.
 */
export function useStallPage(): () => void {
  const { history } = useRouter();
  const navigate = useNavigate();
  const isLeaving = useRef(false);
  return () => {
    if (isLeaving.current) return;
    isLeaving.current = true;
    if (backToTry()) return;
    if (history.canGoBack()) history.back();
    else void navigate({ to: "/topics/$id", params: { id: stallTopic }, replace: true });
  };
}
