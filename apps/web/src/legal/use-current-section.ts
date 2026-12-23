import { useEffect, useState } from "react";
import type { LegalSection } from "./legal-document.ts";

/**
 * The id of the section that stands at the top of the window, for the contents list beside the text.
 * At the end of the page, where the last sections cannot reach the top, it is the one that the address
 * names. Without JavaScript it stays the first one.
 */
export function useCurrentSection(sections: readonly LegalSection[]): string | undefined {
  const [current, setCurrent] = useState(sections[0]?.id);
  useEffect(() => {
    const read = () => setCurrent(sectionInView(sections));
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
      window.removeEventListener("hashchange", read);
    };
  }, [sections]);
  return current;
}

const readingLine = 120;

function sectionInView(sections: readonly LegalSection[]): string | undefined {
  const tops = sections.map(({ id }) => ({
    id,
    top: document.getElementById(id)?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY,
  }));
  const { scrollY, innerHeight } = window;
  const isAtEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const named = tops.find(({ id }) => id === decodeURIComponent(window.location.hash.slice(1)));
  if (isAtEnd && named !== undefined && named.top >= 0 && named.top < innerHeight) return named.id;
  return tops.findLast(({ top }) => top <= readingLine)?.id ?? sections[0]?.id;
}
