import { toneStrokePoint } from "@streetthai/ui";
import type { Clock } from "./clock.ts";
import { find } from "./film-error.ts";
import { clamp, mix, passed, shareAfter, travelled } from "./numbers.ts";
import type { Places } from "./places.ts";
import { jumpTo, type Scroll } from "./scroll.ts";
import type { Studio } from "./studio.ts";
import { farToneHeight } from "./tone-stroke.ts";

export interface BallOptions {
  readonly page: HTMLElement;
  readonly clock: Clock;
  readonly scroll: Scroll;
  readonly signal: AbortSignal;
  getStudio(): Studio;
  getPlaces(): Places;
}

export function listenToBall(options: BallOptions): void {
  const { page, clock, scroll, signal, getStudio, getPlaces } = options;
  const ball = find<HTMLElement>(page, "#street-tone .handle");
  const svg = find<SVGSVGElement>(page, "#street-tone .bent-word svg");
  ball.addEventListener(
    "pointerdown",
    (event) => {
      const { times, visitor, street } = getStudio();
      if (visitor.holdsBall) return;
      event.preventDefault();
      scroll.halt();
      ball.setPointerCapture(event.pointerId);
      visitor.holdsBall = true;
      const [from, to] = [times.moments.far[1], times.moments.near[0]];
      const nearerAt = (time: number) => travelled(passed(time, from, to));
      const nearTone = street.lines.near.said.syllables[0]?.tone ?? "falling";
      const reach = svg.clientHeight * (toneStrokePoint(nearTone, 1).y - farToneHeight);
      const start = { top: event.clientY, share: nearerAt(clock.now) };
      const letGo = new AbortController();
      const held = { signal: AbortSignal.any([signal, letGo.signal]) };
      ball.addEventListener(
        "pointermove",
        ({ clientY }) => {
          const share = clamp(start.share + (clientY - start.top) / reach);
          if (Math.abs(share - start.share) > 0.06) visitor.hasPulled = true;
          const time = mix(from, to, shareAfter(share));
          jumpTo(getPlaces().placeOf(time));
          clock.showAt(time);
        },
        held,
      );
      const rest = () => {
        letGo.abort();
        visitor.holdsBall = false;
        scroll.rideTo(getPlaces().placeOfStop(nearerAt(clock.now) > 0.5 ? "near" : "far"), 1.7);
      };
      for (const name of ["pointerup", "pointercancel"]) ball.addEventListener(name, rest, held);
    },
    { signal },
  );
}
