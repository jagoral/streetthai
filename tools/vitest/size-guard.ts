import { beforeEach } from "vitest";
import { page } from "vitest/browser";

const setSize = page.viewport.bind(page);
/** A window that changes and changes back, as when a phone is turned twice. */
const mostChanges = 2;
let size = "";
let changes = 0;

/**
 * Refuses to change the size of a page that shows something. Each such change can stop the page for good in Chromium
 * (microsoft/playwright#44939), and its tests cannot end then, because their own time limits stop too.
 */
page.extend({
  viewport: async (width: number, height: number) => {
    if (document.body.childElementCount > 0 && size !== nameOf(width, height)) {
      throw new Error(
        `The page already shows something, so ${nameOf(width, height)} comes too late: each change of its size can stop Chromium for good. Set the size before you mount, with one test per size. Only a test about the change itself uses changeSize.`,
      );
    }
    await giveSize(width, height);
  },
});

beforeEach(() => {
  changes = 0;
});

/** Changes the size of a page that shows something, for a test about that change. */
export async function changeOpenSize(width: number, height: number): Promise<void> {
  if (size === nameOf(width, height)) return;
  changes += 1;
  if (changes > mostChanges) {
    throw new Error(
      `One test changes the size of an open page ${mostChanges} times at most, because each change can stop Chromium for good. Mount once per size instead.`,
    );
  }
  await giveSize(width, height);
}

async function giveSize(width: number, height: number): Promise<void> {
  size = nameOf(width, height);
  await setSize(width, height);
}

function nameOf(width: number, height: number): string {
  return `${width} x ${height}`;
}
