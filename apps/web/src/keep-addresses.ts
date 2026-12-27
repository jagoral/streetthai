import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Keeps the email addresses of every built page as they are. Cloudflare replaces an address in a page with
 * "[email protected]" and a script that puts it back. Nobody can read or tap it before that script runs, and
 * React then finds another text than its own. Between these two comments Cloudflare changes nothing.
 *
 * They stand around the whole body. Around one address they would part a sentence that React reads as one text.
 */
export function keepAddresses(publicDir: string): void {
  const files = readdirSync(publicDir, { recursive: true, encoding: "utf8" });
  for (const file of files.filter((name) => name.endsWith(".html"))) {
    const path = join(publicDir, file);
    const html = readFileSync(path, "utf8");
    if (address.test(html)) writeFileSync(path, withAddressesKept(html, file));
  }
}

/** The page with the comments at the start and at the end of its body. */
export function withAddressesKept(html: string, name: string): string {
  const start = /<body[^>]*>/.exec(html);
  const end = html.lastIndexOf("</body>");
  if (start === null || end === -1) throw new BodyError(name);
  const from = start.index + start[0].length;
  return `${html.slice(0, from)}<!--email_off-->${html.slice(from, end)}<!--/email_off-->${html.slice(end)}`;
}

const address = /[\w.+-]+@[\w-]+\.\w/;

/** Thrown when a built page has no body, so that its addresses would be lost unnoticed. */
class BodyError extends Error {
  constructor(name: string) {
    super(`${name} has an email address and no body to mark for Cloudflare.`);
    this.name = "BodyError";
  }
}
