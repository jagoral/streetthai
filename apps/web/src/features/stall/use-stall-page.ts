import { useNavigate, useRouter } from "@tanstack/react-router";
import { useRef } from "react";
import { where } from "../three-places/where.ts";

/**
 * The way out of the talk at the drinks stall: back to where it was opened, or to "Eat and drink" when its
 * address was opened directly. It works once.
 */
export function useStallPage(): () => void {
  const { history } = useRouter();
  const navigate = useNavigate();
  const isLeaving = useRef(false);
  return () => {
    if (isLeaving.current) return;
    isLeaving.current = true;
    if (history.canGoBack()) history.back();
    else void navigate({ to: where.place, params: { id: "eat" }, replace: true });
  };
}
