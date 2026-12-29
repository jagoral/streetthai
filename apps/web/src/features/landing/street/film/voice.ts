import type { AudioPlayer } from "../../../../audio/audio-player.ts";
import type { StreetContent } from "../street-content.ts";
import { actOf, type ActName, type Acts } from "./acts.ts";
import { shownLine, type ShownLine } from "./said-lines.ts";
import type { SpokenLines } from "./spoken-lines.ts";

export interface Voice {
  readonly said: SaidNow | undefined;
  say(line: HTMLElement): Promise<Outcome>;
  stop(): void;
}

export type Outcome = "heard" | "stopped" | "failed";

export interface SaidNow {
  readonly line: HTMLElement;
  readonly shown: ShownLine;
  readonly act: ActName | undefined;
}

export interface VoiceOptions {
  readonly street: StreetContent;
  readonly audio: AudioPlayer;
  readonly lines: SpokenLines;
  getActs(): Acts;
  onChange(said: SaidNow | undefined): void;
  onSound(said: SaidNow): void;
  onMove(): void;
}

export function createVoice(options: VoiceOptions): Voice {
  const { street, audio, lines, getActs, onChange, onSound, onMove } = options;
  let current: SaidNow | undefined;
  let frame = 0;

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

  return {
    get said() {
      return current;
    },
    async say(line) {
      const shown = shownLine(line, street);
      if (shown === undefined) return "failed";
      leave();
      const said: SaidNow = { line, shown, act: actOf(line, shown) };
      current = said;
      onChange(said);
      let hasSound = false;
      const step = () => {
        if (current !== said) return;
        const now = audio.clipTime()?.position;
        if (now !== undefined && now > 0) {
          if (!hasSound) onSound(said);
          hasSound = true;
          lines.pose(line, now, shown.times);
          if (said.act !== undefined) getActs()[said.act].at(now, shown);
          onMove();
        }
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
      const isHeard = await audio.play(shown.said.clip.url).then(
        () => true,
        () => false,
      );
      if (current !== said) return "stopped";
      leave();
      return isHeard ? "heard" : "failed";
    },
    stop() {
      if (current !== undefined) audio.stop();
      leave();
    },
  };
}
