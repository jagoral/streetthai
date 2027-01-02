import { ScriptOnce, useHydrated } from "@tanstack/react-router";
import { useEffect } from "react";

declare global {
  interface Document {
    /** The way back that somebody tapped before the app ran. */
    earlyBack?: HTMLElement | undefined;
  }
}

/** Marks the link that leads back, for `EarlyBack`. */
export const wayBackMark = { "data-way-back": "" } as const;

/**
 * Lets a tap on the way back wait for the app, because only the app knows where that leads: one page is stored for every
 * `?set=` and `?list=` of an address. Without the app the link leads on by itself after three seconds.
 */
export function EarlyBack() {
  const isHydrated = useHydrated();
  useEffect(() => {
    const back = document.earlyBack;
    if (!isHydrated || back === undefined) return;
    document.earlyBack = undefined;
    back.style.opacity = "";
    if (back.isConnected) back.click();
  }, [isHydrated]);
  return import.meta.env.SSR && <ScriptOnce>{earlyBackScript}</ScriptOnce>;
}

export const earlyBackScript = `(function(){var d=document;addEventListener("click",function(e){var b=e.isTrusted&&e.target.closest("[data-way-back]");if(d.documentElement.dataset.hydrated=="true"||!b||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(d.earlyBack)return;d.earlyBack=b;b.style.opacity=".6";setTimeout(function(){if(d.earlyBack)location.href=b.href},3000)},!0)})()`;
