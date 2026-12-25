import type { ClipTime } from "@streetthai/content";
import type { ClipReading } from "../audio/audio-player.ts";

/** Where the voice is on each frame, however unevenly the player's own clock ticks. */
export interface VoiceClock {
  /**
   * Reads the clip on the frame drawn at `time`, in ms. `undefined` until the clip really runs, then
   * a position that never goes back. A clip at its end needs no smoothing.
   */
  at(time: number): ClipTime | undefined;
  /** A clip starts from its beginning: forgets the one before. */
  restart(): void;
}

/**
 * Smooths `read`, the media element's clock. That clock sticks just above 0 while the sound starts,
 * and later repeats a value for some frames. Between readings the voice goes on at the clip's speed,
 * and each new reading pulls it gently back. A reading that stays the same for longer is a clip that
 * stalled, so the voice waits.
 */
export function createVoiceClock(read: () => ClipReading | undefined): VoiceClock {
  let firstSound: number | undefined;
  let voice: Voice | undefined;

  return {
    at(time) {
      const reading = read();
      if (reading === undefined || reading.position <= 0) return undefined;
      const { position, length } = reading;
      if (position >= length) return { position: length, length };
      firstSound ??= position;
      if (voice === undefined) {
        if (position - firstSound < runningAfter) return undefined;
        voice = { position, frame: time, reading: position, readAt: time };
      } else {
        voice = follow(voice, reading, time);
      }
      return { position: Math.min(voice.position, length), length };
    },
    restart() {
      firstSound = undefined;
      voice = undefined;
    },
  };
}

/** Media seconds past the first sound. While a clip starts, Chromium's clock creeps up to 0.012. */
const runningAfter = 0.03;
/** How long a reading may repeat, in ms, before the clip counts as stalled. */
const stalledAfter = 200;
/** The time, in ms, over which a difference from the reading fades. */
const correctionTime = 150;
/** A voice this many media seconds behind the reading catches up at once. */
const lostBehind = 0.3;

interface Voice {
  readonly position: number;
  readonly frame: number;
  readonly reading: number;
  /** The frame on which the reading last changed. */
  readonly readAt: number;
}

function follow(voice: Voice, { position: reading, speed }: ClipReading, time: number): Voice {
  const readAt = reading === voice.reading ? voice.readAt : time;
  const next = { ...voice, frame: time, reading, readAt };
  if (time - readAt > stalledAfter) return next;
  const passed = time - voice.frame;
  const expected = reading + ((time - readAt) / 1000) * speed;
  const moved = voice.position + (passed / 1000) * speed;
  if (expected - moved > lostBehind) return { ...next, position: expected };
  const pull = (expected - moved) * Math.min(1, passed / correctionTime);
  return { ...next, position: Math.max(voice.position, moved + pull) };
}
