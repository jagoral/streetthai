import { useHydrated } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useIsDesktop } from "./stage-window.ts";

export interface ByWidthProps {
  phone: ReactNode;
  desktop: ReactNode;
}

/**
 * A screen with its own layout from 1024px. The server sends both and CSS shows the right one, so the
 * first paint is never the wrong layout; once the app runs, only the one that shows is mounted.
 */
export function ByWidth({ phone, desktop }: ByWidthProps) {
  const hydrated = useHydrated();
  const isDesktop = useIsDesktop();
  return (
    <>
      {(!hydrated || !isDesktop) && (
        <div key="phone" className="contents lg:hidden">
          {phone}
        </div>
      )}
      {(!hydrated || isDesktop) && (
        <div key="desktop" className="hidden lg:contents">
          {desktop}
        </div>
      )}
    </>
  );
}
