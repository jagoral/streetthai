import type { ContentCatalog, TopicPhrase } from "@streetthai/content";
import { linesInTips } from "@streetthai/content/phrase-pages";
import { notFound, redirect } from "@tanstack/react-router";
import { asTitle } from "../../lib/as-title.ts";
import { withoutName } from "../conversation/own-words.ts";
import { isAtReplies } from "../phrases/use-at-replies.ts";
import { where } from "../three-places/where.ts";
import { readPhraseSearch } from "./phrase-search.parse.ts";

/** What the page of a phrase brings with it. */
export interface LoadedPhrase {
  readonly card: TopicPhrase;
  /** What the browser calls the page. It never has the name of the Learner. */
  readonly title: string;
  /** The line that its tip says, when it is free, so that it can play at once. */
  readonly tipLine?: TipLine;
}

/** As much of that line as the tip needs, so that a page carries no more. */
export type TipLine = Pick<TopicPhrase, "id" | "lines">;

export interface AskedAddress {
  readonly pathname: string;
  readonly search: Record<string, unknown>;
}

/** An address with an older id of a phrase leads on to its id of today. */
export async function loadPhrase(
  content: ContentCatalog,
  asked: string,
  { pathname, search }: AskedAddress,
): Promise<LoadedPhrase> {
  const id = content.currentId(asked);
  if (id !== asked) {
    throw redirect({
      to: isAtReplies(pathname) ? where.replies : where.phrase,
      params: { id },
      search: readPhraseSearch(search),
      replace: true,
    });
  }
  const card = await content.getPhrase(id);
  if (card === undefined) throw notFound();
  const { meaning } = withoutName(content).phrases.find((one) => one.id === id) ?? card;
  const title = asTitle(meaning);
  const inTip = linesInTips[id];
  const said = inTip === undefined ? undefined : await content.getPhrase(inTip);
  return said?.access === "free"
    ? { card, title, tipLine: { id: said.id, lines: said.lines } }
    : { card, title };
}
