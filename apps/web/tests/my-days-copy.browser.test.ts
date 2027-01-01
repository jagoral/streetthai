import type { TalkLine } from "@streetthai/content";
import { afterEach, expect, test } from "vitest";
import { dayPictureColours, loadDayPicture } from "../src/features/days/day-pictures.ts";
import { dayPictureWords } from "../src/features/days/day-picture-words.ts";
import { makeCopy } from "../src/features/days/make-copy.ts";
import { dayTold, DiaryPhone, personHeard, talkHeld } from "./diary-samples.ts";

const frames: HTMLIFrameElement[] = [];
afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
});

const pictures = Object.entries(dayPictureWords);

/** A diary with one thing on each of 300 days, and lines that come again as in a real one. */
function threeHundredDays(): DiaryPhone {
  const phone = new DiaryPhone();
  const diary = phone.start();
  for (let place = 0; place < 300; place += 1) {
    const day = new Date(Date.UTC(2026, 2, 9) + place * 86_400_000).toISOString().slice(0, 10);
    const [picture = "sea", word = "the sea"] = pictures[place % pictures.length] ?? [];
    if (place % 50 === 1) diary.tell(talkHeld(day));
    else if (place % 50 === 2) diary.tell(personHeard(day));
    else
      diary.tell(
        dayTold(day, {
          picture: place % 7 === 0 ? "dish/pad-thai" : `days/${picture}`,
          word,
          line: `line-${place % 400}`,
          english: place === 299 ? "The newest <b>day</b>." : `Day ${place}.`,
        }),
      );
  }
  return phone;
}

const silentLine = (id: string, voice: "male" | "female"): TalkLine => ({
  id,
  meaning: id,
  voice,
  access: "free",
  spoken: {
    thai: "ทะเล",
    syllables: [{ soundSpelling: "tá-lee", tone: "high", joinsNext: false }],
    clip: { url: `https://audio.test/${id}-${voice}.mp3`, source: "preview" },
  },
});

/** As large as a clip of ours: silence of 1.6 seconds. */
function silence(): Blob {
  const samples = 26_000;
  const wave = new DataView(new ArrayBuffer(44 + samples));
  const write = (at: number, text: string) => {
    for (const [index, letter] of [...text].entries())
      wave.setUint8(at + index, letter.codePointAt(0) ?? 0);
  };
  write(0, "RIFF");
  wave.setUint32(4, 36 + samples, true);
  write(8, "WAVEfmt ");
  wave.setUint32(16, 16, true);
  wave.setUint16(20, 1, true);
  wave.setUint16(22, 1, true);
  wave.setUint32(24, 16_000, true);
  wave.setUint32(28, 16_000, true);
  wave.setUint16(32, 1, true);
  wave.setUint16(34, 8, true);
  write(36, "data");
  wave.setUint32(40, samples, true);
  new Uint8Array(wave.buffer).fill(128, 44);
  return new Blob([wave], { type: "audio/wav" });
}

async function open(html: string) {
  const frame = document.createElement("iframe");
  frames.push(frame);
  const address = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const { promise, resolve } = Promise.withResolvers<void>();
  frame.addEventListener("load", () => resolve());
  frame.src = address;
  document.body.append(frame);
  await promise;
  URL.revokeObjectURL(address);
  const { contentDocument: page, contentWindow: view } = frame;
  if (page === null || view === null) throw new Error("the copy did not open");
  return { page, view };
}

test("a copy of 300 days opens by itself without a request, and is smaller than 10 MB", async () => {
  const phone = threeHundredDays();
  const diary = phone.start();
  const clip = silence();
  const asked: string[] = [];
  const { html } = await makeCopy({
    entries: diary.read().entries,
    today: diary.today(),
    now: new Date("2027-01-02T19:00:00"),
    voice: "female",
    lineOf: silentLine,
    loadPicture: loadDayPicture,
    pictureColours: dayPictureColours,
    loadClip: async (url) => {
      asked.push(url);
      return clip;
    },
  });
  expect(new TextEncoder().encode(html).length).toBeLessThan(10_000_000);
  expect(asked.length).toBeGreaterThan(200);

  const { page, view } = await open(html);
  expect(page.querySelectorAll("article")).toHaveLength(300);
  expect(page.querySelector("h3")?.textContent).toBe("The newest <b>day</b>.");
  const drawn = [...page.querySelectorAll<SVGGraphicsElement>("article > svg")];
  expect(drawn.length).toBeGreaterThan(280);
  expect(drawn.every((picture) => picture.getBBox().width > 0)).toBe(true);
  const sounds = [...page.querySelectorAll("audio")];
  expect(sounds.length).toBeGreaterThan(200);
  const [newest] = sounds;
  if (newest === undefined) throw new Error("no sound");
  newest.muted = true;
  newest.load();
  await expect.poll(() => newest.readyState).toBeGreaterThan(0);
  expect(newest.duration).toBeCloseTo(1.6, 0);
  expect(page.body.textContent).toContain("With every sound this file would be too large.");
  const requests = view.performance
    .getEntriesByType("resource")
    .filter(({ name }) => !name.startsWith("data:"));
  expect(requests).toEqual([]);

  const back = new DiaryPhone();
  expect(back.start().openCopy(html)).toEqual({ isOpen: true, days: 300 });
  expect(JSON.stringify(back.start().read().entries)).toBe(JSON.stringify(diary.read().entries));
});

test("every picture of a day and of a dish can be in a copy, and a name that no picture has is left out", async () => {
  const names = [...Object.keys(dayPictureWords).map((name) => `days/${name}`), "food/noodles"];
  for (const file of await Promise.all(
    [...names, "ploy/lunch-two", "dish/pad-thai"].map(loadDayPicture),
  ))
    expect(file).toMatch(/<symbol id="(picture|small)"/);
  expect(
    await Promise.all(["constructor", "days/constructor", "gone"].map(loadDayPicture)),
  ).toEqual([undefined, undefined, undefined]);
});

test("a copy lets no script run and no request out, also when somebody has changed it", async () => {
  const phone = new DiaryPhone();
  phone.start().tell(dayTold("2027-01-02"));
  const { html } = await makeCopy({
    entries: phone.start().read().entries,
    today: "2027-01-02",
    now: new Date("2027-01-02T19:00:00"),
    voice: "female",
    lineOf: silentLine,
    loadPicture: loadDayPicture,
    pictureColours: dayPictureColours,
    loadClip: async () => undefined,
  });
  const changed = html.replace(
    "<h1>",
    '<script>document.title = "run"</script><img src="/from-the-copy.png" alt="" onerror="document.title = \'run\'"><h1>',
  );
  const { page, view } = await open(changed);
  expect(page.title).toBe("My days");
  const names = view.performance.getEntriesByType("resource").map(({ name }) => name);
  expect(names.join()).not.toContain("from-the-copy");

  const fresh = new DiaryPhone().start();
  fresh.openCopy(changed);
  expect(fresh.read().entries).toHaveLength(1);
});
