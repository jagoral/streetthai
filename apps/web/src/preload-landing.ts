import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Has the built page of `/` ask for the code of the landing page, but only where it shows that page. A link in the head would
 * load it for everybody. Without this the browser would hear of it only from the app, one round trip later.
 */
export function preloadLanding(publicDir: string): void {
  const page = join(publicDir, "index.html");
  const [file, ...others] = readdirSync(join(publicDir, "assets")).filter((name) =>
    landingFile.test(name),
  );
  if (file === undefined || others.length > 0)
    throw new LandingFileError("the code of the landing page in one file");
  const code = readFileSync(join(publicDir, "assets", file), "utf8");
  writeFileSync(page, withLandingPreload(readFileSync(page, "utf8"), file, code));
}

/**
 * The page with a script behind its marks that asks for `file`, and for each file that it needs and the page does not name.
 * A file that does not come is asked for once more as a script, because `watch-loading.ts` helps a page that lacks a script.
 */
export function withLandingPreload(html: string, file: string, code: string): string {
  const needed = [...code.matchAll(importedFile)].flatMap(([, name]) => name ?? []);
  const later = [file, ...new Set(needed)].filter(
    (name) => !html.includes(`href="/assets/${name}"`),
  );
  const at = html.indexOf(landingInHtml);
  if (at < 0) throw new LandingFileError("the landing page in the HTML");
  const script = preloadScript('"landing" in document.documentElement.dataset', later);
  const marks = html.indexOf(endOfScript, html.lastIndexOf(marksScript, at)) + endOfScript.length;
  return `${html.slice(0, marks)}${script}${html.slice(marks)}`;
}

/** Asks for these files when `condition` holds as the page is read. They wait for the code that the page starts with. */
export function preloadScript(condition: string, files: readonly string[]): string {
  return `<script>if(${condition})${JSON.stringify(files)}.forEach(function(f){var l=document.createElement("link");l.rel="modulepreload";l.fetchPriority="low";l.href="/assets/"+f;l.onerror=function(){var s=document.createElement("script");s.type="module";s.src=l.href;document.head.append(s)};document.head.append(l)});document.currentScript.remove()</script>`;
}

const landingFile = /^landing-here-.+\.js$/;
const landingInHtml = 'data-first="landing"';
const marksScript = "delete d.landing";
const endOfScript = "</script>";
/** Each file that the code of another one needs at once. */
export const importedFile = /(?:from|import)\s*"\.\/([^"]+\.js)"/g;

/** Thrown when the build has changed so that somebody new would wait longer for the landing page. */
class LandingFileError extends Error {
  constructor(missing: string) {
    super(`The build has not ${missing}`);
    this.name = "LandingFileError";
  }
}
