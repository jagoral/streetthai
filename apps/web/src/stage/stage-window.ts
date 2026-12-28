import { useSyncExternalStore } from "react";

/** The browser window as the desktop frames measure it. */
export interface StageWindow {
  /** Its size in frame px, which grow with the browser's font size. */
  readonly width: number;
  readonly height: number;
  /** How many CSS px one frame px is: 1 at the default browser font size. */
  readonly scale: number;
}

/** Follows the window. The server and the first render in the browser assume a 1280x800 window. */
export function useStageWindow(): StageWindow {
  return useSyncExternalStore(subscribe, readWindow, () => assumed);
}

/** Whether the window is wide enough for the desktop layout. `false` on the server. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, isDesktopWindow, () => false);
}

/** Whether the window is wide enough for the desktop layout right now. */
export function isDesktopWindow(): boolean {
  return matchMedia(desktopQuery).matches;
}

/** How much larger than usual the text of the page is right now. */
export function textScale(): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / defaultFontSize;
}

const desktopQuery = "(width >= 1024px)";
const defaultFontSize = 16;
const assumed: StageWindow = { width: 1280, height: 800, scale: 1 };
let last = assumed;

function readWindow(): StageWindow {
  const scale = textScale();
  const width = window.innerWidth / scale;
  const height = window.innerHeight / scale;
  if (last.width !== width || last.height !== height || last.scale !== scale) {
    last = { width, height, scale };
  }
  return last;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}
