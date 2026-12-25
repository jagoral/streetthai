import type { PhraseAccess } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { passHeading } from "../phrases/pass-heading.ts";

/** A Topic, or something else that is free or needs the Thailand Pass, such as a Word Set. */
export interface Listed {
  readonly access: PhraseAccess;
}

export interface AccessSection<Item extends Listed> {
  /** Nothing when the list has only one part. */
  readonly heading: string | undefined;
  /** Whether its items need the Thailand Pass and the Learner does not have it, as far as is known. */
  readonly isPaid: boolean;
  readonly items: readonly Item[];
}

/**
 * A list of Topics or Word Sets in its parts. With paid access it is one list in the order of the library map;
 * otherwise the free ones stand first. An empty part is left out.
 */
export function accessSections<Item extends Listed>(
  items: readonly Item[],
  access: ListAccess | undefined,
): readonly AccessSection<Item>[] {
  const parts: readonly AccessSection<Item>[] =
    access?.hasPaidAccess === true
      ? [{ heading: undefined, isPaid: false, items }]
      : [
          { heading: "Free", isPaid: false, items: items.filter(isFree) },
          {
            heading: passHeading,
            isPaid: true,
            items: items.filter((item) => !isFree(item)),
          },
        ];
  return parts.filter((part) => part.items.length > 0);
}

function isFree({ access }: Listed): boolean {
  return access === "free";
}
