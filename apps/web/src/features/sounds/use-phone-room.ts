import { useLayoutEffect, useState, type RefObject } from "react";
import type { PhoneGrid, PhoneRoom } from "./intro-layout.ts";

/**
 * The room for the words between the text at the top and the player, on the phone it stands on. While the
 * screen is open, the page scrolls a word that has the focus or is said clear of the player.
 */
export function usePhoneRoom(screen: RefObject<HTMLElement | null>): Room {
  const [room, setRoom] = useState(typicalRoom);
  useLayoutEffect(() => {
    const element = screen.current;
    if (element === null) return;
    const measure = () => {
      const next = measureRoom(element);
      const player = element.querySelector<HTMLElement>(playerSelector)?.offsetHeight ?? 0;
      document.documentElement.style.scrollPaddingBottom = `${player + Math.min(12, window.innerHeight / 50)}px`;
      if (next === undefined) return;
      setRoom((last) => (isSameRoom(last, next) ? last : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const part of element.querySelectorAll(measuredParts)) observer.observe(part);
    window.addEventListener("resize", measure);
    return () => {
      document.documentElement.style.scrollPaddingBottom = "";
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [screen]);
  return room;
}

type Room = Omit<PhoneRoom, "label">;

const typicalRoom: Room = { width: 342, height: 558, isLow: false, grid: "wide", textScale: 1 };
const usualTextSize = 16;
const playerSelector = '[data-slot="screen-footer"]';
const measuredParts = `[data-slot="sound-words"], [data-slot="sound-text"], ${playerSelector}`;

function isSameRoom(one: Room, other: Room): boolean {
  return (
    one.width === other.width &&
    one.height === other.height &&
    one.isLow === other.isLow &&
    one.textScale === other.textScale &&
    one.grid === other.grid
  );
}

/** Follows the conditions of the classes in `sounds-screen.tsx`, which grow with the text size. */
function gridOf(width: number, textScale: number): PhoneGrid {
  if (matchMedia("(height < 28rem) and (30rem <= width < 1024px)").matches) return "sideways";
  return width >= 304 * textScale ? "wide" : "narrow";
}

function measureRoom(screen: HTMLElement): Room | undefined {
  const words = screen.querySelector<HTMLElement>('[data-slot="sound-words"]');
  const footer = screen.querySelector<HTMLElement>(playerSelector);
  if (words === null || footer === null) return undefined;
  const top = words.getBoundingClientRect().top - screen.getBoundingClientRect().top;
  const width = words.clientWidth;
  const textScale =
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / usualTextSize;
  return {
    width,
    height: Math.floor(window.innerHeight - footer.offsetHeight - top),
    isLow: window.innerHeight < 800,
    grid: gridOf(width, textScale),
    textScale,
  };
}
