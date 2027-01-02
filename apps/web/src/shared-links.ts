import type { BuildMode, ContentCatalog } from "@streetthai/content";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { landingPhrases } from "./features/landing/landing-content.ts";
import { streetWords } from "./features/landing/street/street-words.ts";

/** What a chat shows for a link to one page, beside `sharePicture`. */
export interface SharedLink {
  readonly route: string;
  readonly title: string;
  readonly text: string;
}

/** The picture of every shared link. The phone never stores it, because the app itself does not show it. */
export const sharePicture = { file: "share-picture.png", width: 1200, height: 630 } as const;

/**
 * The pages that have a text and a picture of their own in a chat: the landing page, the dishes and every Topic. The words
 * are the ones on the page, or what a Topic says that the Learner can say after it.
 */
export function sharedLinks({
  topics,
  dishCount,
}: Pick<ContentCatalog, "topics" | "dishCount">): readonly SharedLink[] {
  const { first } = landingPhrases({ topics });
  const landing = { route: "/", title: streetWords.title.join(" "), text: streetWords.examples };
  const food = {
    route: "/food",
    title: "Dishes",
    text: "Open a dish to learn how to order it in Thai.",
  };
  return [
    ...(first === undefined ? [] : [landing]),
    ...(dishCount === 0 ? [] : [food]),
    ...topics.flatMap(({ id, title, canSay }) =>
      canSay === undefined ? [] : [{ route: `/topics/${id}`, title, text: canSay }],
    ),
  ];
}

/**
 * Writes the texts into the built pages. Only chats read them, so they stay out of the code that a phone loads.
 */
export function writeSharedLinks(
  publicDir: string,
  links: readonly SharedLink[],
  mode: BuildMode,
): void {
  for (const link of links) {
    const page = join(publicDir, link.route, "index.html");
    writeFileSync(page, withSharedLink(readFileSync(page, "utf8"), link, mode));
  }
}

/** The page with what a chat reads at the end of its head. */
export function withSharedLink(html: string, link: SharedLink, mode: BuildMode): string {
  const end = html.indexOf("</head>");
  if (end < 0) throw new SharedLinkError(link.route);
  const tags = {
    "og:site_name": "StreetThai",
    "og:type": "website",
    "og:title": `${link.title} · StreetThai`,
    "og:description": link.text,
    "og:image": `${origins[mode]}/${sharePicture.file}`,
    "og:image:width": `${sharePicture.width}`,
    "og:image:height": `${sharePicture.height}`,
    "og:image:alt": "The logo of StreetThai, a Thai letter with a red ball",
  };
  const head = Object.entries(tags)
    .map(([name, text]) => `<meta property="${name}" content="${escaped(text)}"/>`)
    .join("");
  const text = `<meta name="description" content="${escaped(link.text)}"/>`;
  return `${html.slice(0, end)}${text}${head}<meta name="twitter:card" content="summary_large_image"/>${html.slice(end)}`;
}

/** A chat takes a picture only from a whole address. A preview of a PR shows the one of staging. */
const origins = {
  live: "https://streetthai.app",
  "user-testing": "https://staging.streetthai.app",
  internal: "https://staging.streetthai.app",
} as const satisfies Record<BuildMode, string>;

function escaped(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

class SharedLinkError extends Error {
  constructor(route: string) {
    super(`The built page ${route} has no head`);
    this.name = "SharedLinkError";
  }
}
