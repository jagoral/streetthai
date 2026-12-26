import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Puts the pictures of the first kind of dish into the built page of Food, so that they stand there with the first
 * words. On a slow line a picture of its own waits behind all the code of the page, for some seconds.
 */
export function writePlatesInPage(publicDir: string): void {
  const page = join(publicDir, "food/index.html");
  const read = (address: string) => readFileSync(join(publicDir, address), "utf8");
  writeFileSync(page, withPlatesInPage(readFileSync(page, "utf8"), read));
}

/** The page with the pictures of its first section inside it. `read` gives the picture file at an address. */
export function withPlatesInPage(html: string, read: (address: string) => string): string {
  const start = html.indexOf('<section data-kind="');
  const end = html.indexOf("</section>", start);
  const drawings: string[] = [];
  const section = html.slice(start, end).replace(largePicture, (_, address: string) => {
    const id = `in-page-${drawings.length}`;
    const [, box, drawing] = read(address).match(largeDrawing) ?? [];
    if (box === undefined || drawing === undefined) throw new PlateError(address);
    drawings.push(`<symbol id="${id}"${box}>${drawing}</symbol>`);
    return `<use href="#${id}"`;
  });
  if (start < 0 || drawings.length === 0) throw new PlateError("the page of Food");
  const store = `<svg aria-hidden="true" width="0" height="0" style="position:absolute">${drawings.join("")}</svg>`;
  return `${html.slice(0, start)}${section}${html.slice(end).replace("</body>", () => `${store}</body>`)}`;
}

const largePicture = /<use href="([^"#]+)#large"/g;

const largeDrawing = /<symbol id="large"([^>]*)>(.*?)<\/symbol>/s;

class PlateError extends Error {
  constructor(place: string) {
    super(`There is no large picture of a dish in ${place}`);
    this.name = "PlateError";
  }
}
