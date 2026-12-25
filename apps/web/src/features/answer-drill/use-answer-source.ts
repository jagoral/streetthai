import type { ContentCatalog, PaidAccess } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { PlaceStore } from "../topics/places.ts";
import type { AnswerSource } from "./answer-questions.ts";
import { loadAnswerSource, waitsForAccess } from "./met-phrases.ts";

export interface UseAnswerSourceOptions {
  content: ContentCatalog;
  places: PlaceStore;
  access: PaidAccess | undefined;
}

/**
 * The phrases to ask about, or `undefined` while they load. They load once, after hydration, so that the page
 * holds none of them, and stay the same while the exercise is open.
 */
export function useAnswerSource({
  content,
  places,
  access,
}: UseAnswerSourceOptions): Pick<AnswerSource, "met" | "starters"> | undefined {
  const hydrated = useHydrated();
  const [source, setSource] = useState<Pick<AnswerSource, "met" | "starters"> | undefined>();
  const [problem, setProblem] = useState<unknown>();
  const isLoaded = source !== undefined;

  useEffect(() => {
    if (!hydrated || isLoaded) return;
    const options = { content, places: places.read(), access };
    if (waitsForAccess(options)) return;
    let isWanted = true;
    loadAnswerSource(options).then(
      (loaded) => {
        if (isWanted) setSource(loaded);
      },
      (error: unknown) => {
        if (isWanted) setProblem(error);
      },
    );
    return () => {
      isWanted = false;
    };
  }, [access, content, hydrated, isLoaded, places]);

  if (problem !== undefined) throw problem;
  return source;
}
