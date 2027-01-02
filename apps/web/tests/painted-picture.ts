import { page } from "vitest/browser";

/**
 * The colour on the screen at a part of the way across and down a picture. It waits for the files of the
 * picture and takes one screenshot, with no time limit of its own: on a busy computer a screenshot can
 * take longer than the second that a poll allows.
 */
export async function paintedAt(
  picture: Element,
  across: number,
  down: number,
): Promise<readonly number[]> {
  await Promise.all(shownUses(picture).map(loaded));
  const base64 = await page.screenshot({ element: picture, save: false });
  const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
  const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
  if (context === null) throw new Error("no canvas");
  context.drawImage(image, 0, 0);
  const at = [Math.round(image.width * across), Math.round(image.height * down)] as const;
  return [...context.getImageData(...at, 1, 1).data].slice(0, 3);
}

export function channelsOf(hex: string): readonly number[] {
  return [...hex.matchAll(/[0-9a-f]{2}/g)].map(([pair]) => Number.parseInt(pair, 16));
}

/** The drawing of a picture that the page shows, when it holds one for each width of the screen. */
export function shownUse(picture: Element): SVGUseElement {
  const [shown, ...others] = shownUses(picture);
  if (shown === undefined || others.length > 0) throw new Error("not exactly one drawing is shown");
  return shown;
}

/** A drawing has no size until its file is there. */
export async function loaded(use: SVGUseElement): Promise<void> {
  if (use.getBBox().width > 0) return;
  await new Promise((resolve) => {
    use.addEventListener("load", resolve, { once: true });
  });
}

function shownUses(picture: Element): readonly SVGUseElement[] {
  return [...picture.querySelectorAll("use")].filter(
    (use) => getComputedStyle(use).display !== "none",
  );
}
