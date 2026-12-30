import { toneStrokePoint } from "@streetthai/ui";
import { find } from "./film-error.ts";
import type { Glide } from "./glide.ts";
import { clamp } from "./numbers.ts";
import type { Studio } from "./studio.ts";
import { farToneHeight } from "./tone-stroke.ts";

export interface HandleOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  readonly glide: Glide;
  getStudio(): Studio;
  onPull(): void;
  onLetGo(name: "far" | "near"): void;
}

export function listenToHandle(options: HandleOptions): void {
  const { page, signal, glide, getStudio, onPull, onLetGo } = options;
  const ball = find<HTMLElement>(page, "#street-tone .handle");
  const svg = find<SVGSVGElement>(page, "#street-tone .bent-word svg");
  let isHeld = false;
  ball.addEventListener(
    "pointerdown",
    (event) => {
      if (isHeld) return;
      const { map, street } = getStudio();
      event.preventDefault();
      ball.setPointerCapture(event.pointerId);
      isHeld = true;
      const [far, gap] = [map.placeOf("far"), map.gap];
      const nearTone = street.lines.near.said.syllables[0]?.tone ?? "falling";
      const reach = svg.clientHeight * (toneStrokePoint(nearTone, 1).y - farToneHeight);
      const shareNow = () => clamp((window.scrollY - far) / gap);
      const start = { top: event.clientY, share: shareNow() };
      const letGo = new AbortController();
      const held = { signal: letGo.signal };
      signal.addEventListener("abort", () => letGo.abort(), held);
      ball.addEventListener(
        "pointermove",
        ({ clientY }) => {
          const share = clamp(start.share + (clientY - start.top) / reach);
          if (Math.abs(share - start.share) > 0.06) onPull();
          glide.hold(far + share * gap);
        },
        held,
      );
      const rest = () => {
        letGo.abort();
        isHeld = false;
        const name = shareNow() > 0.5 ? "near" : "far";
        glide.to(map.placeOf(name));
        onLetGo(name);
      };
      for (const name of ["pointerup", "pointercancel"]) ball.addEventListener(name, rest, held);
    },
    { signal },
  );
}
