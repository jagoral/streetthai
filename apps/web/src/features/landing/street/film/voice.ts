import type { AudioPlayer } from "../../../../audio/audio-player.ts";
import type { StreetContent } from "../street-content.ts";
import { actOf, momentAt, type ActName, type Acts } from "./acts.ts";
import { shownLine, type ShownLine } from "./said-lines.ts";
import type { SpokenLines } from "./spoken-lines.ts";

export interface Voice {
  readonly said: SaidNow | undefined;
  hear(line: HTMLElement): void;
  rideSilently(line: HTMLElement): void;
  rideAt(line: HTMLElement, share: number): void;
  stop(): void;
}

export interface SaidNow {
  readonly line: HTMLElement;
  readonly act: ActName | undefined;
  readonly isAsked: boolean;
}

export interface VoiceOptions {
  readonly street: StreetContent;
  readonly audio: AudioPlayer;
  readonly lines: SpokenLines;
  getActs(): Acts;
  onChange(said: SaidNow | undefined): void;
  onMove(): void;
}

interface Ride extends SaidNow {
  readonly shown: ShownLine;
}

export function createVoice(options: VoiceOptions): Voice {
  const { street, audio, lines, getActs, onChange, onMove } = options;
  let current: Ride | undefined;
  let frame = 0;
  const scrolled = new Map<HTMLElement, ActName | undefined>();

  function begin(line: HTMLElement, isAsked: boolean): Ride | undefined {
    const shown = shownLine(line, street);
    if (shown === undefined) return undefined;
    leave();
    for (const other of scrolled.keys()) restScrolled(other);
    current = { line, shown, act: actOf(line, shown), isAsked };
    onChange(current);
    return current;
  }

  function pose({ line, shown, act }: Omit<Ride, "isAsked">, now: number): void {
    lines.pose(line, now, shown.times);
    if (act !== undefined) getActs()[act].at(now, shown);
  }

  function leave(): void {
    cancelAnimationFrame(frame);
    if (current === undefined) return;
    const { line, act } = current;
    current = undefined;
    lines.rest(line);
    if (act !== undefined) getActs()[act].rest();
    onChange(undefined);
    onMove();
  }

  function restScrolled(line: HTMLElement): void {
    const act = scrolled.get(line);
    scrolled.delete(line);
    lines.rest(line);
    if (act !== undefined) getActs()[act].rest();
  }

  function rideInSilence(ride: Ride): void {
    let from: number | undefined;
    const step = (time: number) => {
      if (current !== ride) return;
      from ??= time;
      const now = (time - from) / 1000;
      if (now >= ride.shown.times.length) return leave();
      pose(ride, now);
      onMove();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  async function rideWithSound(ride: Ride): Promise<void> {
    let hasBegun = false;
    const step = () => {
      if (current !== ride) return;
      const now = audio.clipTime()?.position;
      if (now !== undefined) {
        hasBegun = true;
        pose(ride, now);
        onMove();
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const isHeard = await audio.play(ride.shown.said.clip.url).then(
      () => true,
      () => false,
    );
    if (current !== ride) return;
    cancelAnimationFrame(frame);
    if (isHeard || hasBegun) leave();
    else rideInSilence(ride);
  }

  return {
    get said() {
      return current;
    },
    hear(line) {
      const ride = begin(line, true);
      if (ride !== undefined) void rideWithSound(ride);
    },
    rideSilently(line) {
      if (current?.isAsked) audio.stop();
      const ride = begin(line, false);
      if (ride !== undefined) rideInSilence(ride);
    },
    rideAt(line, share) {
      if (current !== undefined) return;
      if (share <= 0 || share >= 1) {
        if (scrolled.has(line)) restScrolled(line);
        return;
      }
      const shown = shownLine(line, street);
      if (shown === undefined) return;
      const act = actOf(line, shown);
      scrolled.set(line, act);
      pose({ line, shown, act }, momentAt(shown.times, share));
    },
    stop() {
      if (current?.isAsked) audio.stop();
      leave();
      for (const line of scrolled.keys()) restScrolled(line);
    },
  };
}
