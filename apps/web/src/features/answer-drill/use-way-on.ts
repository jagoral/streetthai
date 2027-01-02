import type { LinkProps } from "@tanstack/react-router";
import { useLastPlace } from "../../lib/came-from.tsx";
import { where } from "../three-places/where.ts";
import { toNextPhrase, toToday } from "./answers-words.ts";

export interface WayOn {
  readonly to: NonNullable<LinkProps["to"]>;
  readonly words: string;
}

/** Where Listen to answers leads on: to the next phrase on Learn, or to *Today* when the three places led here. */
export function useWayOn(): WayOn {
  const from = useLastPlace();
  return from === undefined
    ? { to: "/", words: toNextPhrase }
    : { to: where.today, words: toToday };
}
