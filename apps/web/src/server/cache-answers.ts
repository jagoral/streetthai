import { definePlugin } from "nitro";

/**
 * What the server says about how long a browser may keep an answer. A page, `sw.js` and every other answer
 * without a word of its own may be kept, but the browser asks each time, so nobody sees an old version by the
 * guess of a browser. Files with a hash in their name and pictures get their time from `routeRules`.
 */
export default definePlugin((app) => {
  app.hooks.hook("request", ({ req }) => askByTag(req.headers));
  app.hooks.hook("response", keepNoLonger);
});

/**
 * Lets only the tag of a file say that it is unchanged. Nitro also answers so when the file of the browser is
 * newer than its own, which after a return to an older build keeps the page of the wrong one. Cloudflare
 * marks the tag of a file that it compresses as weak, and Nitro compares it letter by letter.
 */
export function askByTag(headers: Headers): void {
  headers.delete("if-modified-since");
  const tag = headers.get("if-none-match");
  if (tag?.startsWith("W/")) headers.set("if-none-match", tag.slice("W/".length));
}

/** A failed answer is never kept, also at an address whose file could be kept for a year. */
export function keepNoLonger({ headers, status }: Pick<Response, "headers" | "status">): void {
  if (status >= 400) headers.set("cache-control", "no-store");
  else if (!headers.has("cache-control")) headers.set("cache-control", "no-cache");
}
