import greetings from "../src/content/packs/greetings.json" with { type: "json" };
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block" });

test("a learner goes from Today to Phrases, opens a place, hears a line on its row and again on its own page", async ({
  page,
}) => {
  const card = greetings.phrases.find(({ id }) => id === "how-much");
  if (card === undefined) throw new Error("the committed pack lacks the phrase about the price");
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
  await page.getByRole("link", { name: "Buy and pay" }).click();
  const play = page.getByRole("button", { name: `Play: ${card.meaning}` });
  await play.click();
  await expect.poll(startedClips).toEqual([{ src: clipUrl, outcome: "playing" }]);
  await page.getByRole("link", { name: `${card.meaning} Open` }).click();
  await expect(page.getByRole("heading", { level: 2, name: card.meaning })).toBeVisible();
  await play.and(page.locator('[aria-pressed="false"]')).click();

  await expect.poll(startedClips).toEqual([
    { src: clipUrl, outcome: "playing" },
    { src: clipUrl, outcome: "playing" },
  ]);
});

interface StartedClip {
  src: string;
  outcome: string;
}
