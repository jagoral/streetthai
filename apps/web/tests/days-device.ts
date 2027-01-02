import { expect } from "vitest";
import { createDiary, type Diary } from "../src/features/days/diary.ts";
import type { Told } from "../src/features/days/diary-entry.ts";
import { dayKeyPrefix } from "../src/features/days/diary-keys.ts";
import { createTalksDone } from "../src/features/daily-talk/talks-done.ts";
import type { DaysPhone } from "../src/features/my-days/days-phone.ts";
import type { MountedApp } from "./app-harness.tsx";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { mapStorage } from "./map-storage.ts";
import { deviceAfterTalks, mountPlaces, type PlacesSetup } from "./places-device.ts";

/** A phone whose signal, sounds and files a test decides. */
export class FakeDaysPhone implements DaysPhone {
  clock = new FakeRideMotion();
  hasSignal = true;
  /** The recordings that it holds, which sound without a signal. */
  readonly clips = new Map<string, Blob>();
  /** The files that somebody saved or sent. */
  readonly files: File[] = [];
  /** Somebody closes the share sheet without choosing anything. */
  closesSheet = false;

  canPlay = async (url: string): Promise<boolean> => this.hasSignal || this.clips.has(url);

  loadClip = async (url: string): Promise<Blob | undefined> => {
    if (!this.hasSignal) return this.clips.get(url);
    return new Blob(["sound"], { type: "audio/mpeg" });
  };

  keep = async (file: File): Promise<boolean> => {
    if (this.closesSheet) return false;
    this.files.push(file);
    return true;
  };
}

export interface DaysSetup extends PlacesSetup {
  /** What was told, the first evening first. */
  told?: readonly Told[];
  /** Whole talks that the account knows and the diary does not. */
  talksBefore?: readonly string[];
  /** The date on which the app opens. It is seven in the evening. */
  today?: string;
  /** Changes the diary before the app opens, such as with a copy. */
  diary?: (diary: Diary) => void;
}

export interface MountedDays extends MountedApp {
  readonly phone: FakeDaysPhone;
  readonly local: Map<string, string>;
  /** Every entry of the diary as the phone keeps it, in one text. */
  readonly kept: () => string;
}

export const today = "2027-01-02";

/** The app with the whole library, on a phone where somebody told these days. */
export async function mountDays(path: string, setup: DaysSetup = {}): Promise<MountedDays> {
  const {
    told = [],
    talksBefore = [],
    today: day = today,
    diary: change,
    learned = [],
    local = deviceAfterTalks({ learned }),
    ...rest
  } = setup;
  const open = () => mapStorage(local);
  const clock = { at: day };
  const diary = createDiary(open, { now: () => new Date(`${clock.at}T19:00:00`) });
  for (const one of told) {
    clock.at = one.day;
    diary.tell(one);
  }
  clock.at = day;
  change?.(diary);
  const talksDone = createTalksDone(open);
  for (const talk of talksBefore) talksDone.finishTalk(talk);
  const phone = new FakeDaysPhone();
  const app = await mountPlaces(path, {
    ...rest,
    local,
    daysPhone: phone,
    now: new Date(`${day}T19:00:00`),
  });
  return {
    ...app,
    phone,
    local,
    kept: () =>
      JSON.stringify([...local].filter(([key]) => key.startsWith(dayKeyPrefix)).toSorted(byKey)),
  };
}

function byKey([one]: [string, string], [other]: [string, string]): number {
  return one < other ? -1 : 1;
}

/**
 * Lets time pass, with a frame every 20 ms. React begins to count a moment after the page shows what it counts, so it
 * catches up before the first frame and after each one.
 */
export async function letPass(
  { phone: { clock }, catchUp }: MountedDays,
  ms: number,
): Promise<void> {
  const isCounting = () => {
    catchUp();
    return clock.running;
  };
  await expect.poll(isCounting, { interval: 4 }).toBe(true);
  for (let left = ms; left > 0; left -= 20) {
    clock.advance(Math.min(20, left));
    catchUp();
  }
}

/** The clip that plays comes to its end, and the page hears of it. `clips` is how many were started so far. */
export async function soundEnds({ audio, catchUp }: MountedDays, clips: number): Promise<void> {
  await expect.poll(() => audio.started.length, { interval: 4 }).toBe(clips);
  audio.finish();
  await new Promise((resolve) => setTimeout(resolve));
  catchUp();
}
