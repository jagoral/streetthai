import firstDays from "../src/content/packs/first-days.json" with { type: "json" };
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block" });

test("a learner goes from Home to Phrases, hears a phrase of the open Topic with a click, stops it on its row and Play starts it again", async ({
  page,
}) => {
  const card = firstDays.phrases.find(({ id }) => id === "can-i-pay-by-card");
  if (card === undefined) throw new Error("the committed pack lacks the first phrase of the list");
  const title = card.meaning.replace(/\.$/, "");
  const clipUrl = card.lines.male.clip.url;
  await page.addInitScript(() => {
    const started: StartedClip[] = [];
    Object.assign(window, { startedClips: started });
    const clipOfBlob = new WeakMap<object, string>();
    const clipOfAddress = new Map<string, string>();
    const readBlob = Response.prototype.blob;
    Response.prototype.blob = async function readAndRecord(this: Response) {
      const blob = await readBlob.call(this);
      clipOfBlob.set(blob, this.url);
      return blob;
    };
    const createObjectURL = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      const address = createObjectURL(blob);
      clipOfAddress.set(address, clipOfBlob.get(blob) ?? address);
      return address;
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function playAndRecord(this: HTMLMediaElement) {
      const isSilentStart = this.muted && this.src.startsWith("data:audio/wav");
      if (isSilentStart) return play.call(this);
      const entry = { src: clipOfAddress.get(this.src) ?? this.src, outcome: "pending" };
      started.push(entry);
      const playing = play.call(this);
      playing.then(
        () => (entry.outcome = "playing"),
        (error: unknown) => (entry.outcome = String(error)),
      );
      return playing;
    };
  });

  const startedClips = () => page.evaluate(() => Reflect.get(window, "startedClips"));

  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Phrases" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  await page.getByRole("link", { name: /^First days, / }).click();
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: title, exact: true })).toBeVisible();
  await expect.poll(startedClips).toEqual([{ src: clipUrl, outcome: "playing" }]);
  await page.getByRole("link", { name: `${title}, open` }).click();
  await page.getByRole("button", { name: `Play: ${card.meaning}`, pressed: false }).click();

  await expect.poll(startedClips).toEqual([
    { src: clipUrl, outcome: "playing" },
    { src: clipUrl, outcome: "playing" },
  ]);
});

interface StartedClip {
  src: string;
  outcome: string;
}
