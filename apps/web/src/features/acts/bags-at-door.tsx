import { useEffect, useId, useLayoutEffect, useState } from "react";
import { eachFrame, type TalkClock } from "../daily-talk/talk-clock.ts";
import {
  bagsAt,
  comeTime,
  fallTime,
  fourthAt,
  hookOf,
  knob,
  threeOnKnob,
  type HangingBag,
} from "./door-bags.ts";
import type { Point } from "./gecko-shapes.ts";
import { MangoBag } from "./mango-bag.tsx";

/** The fourth bag: not there yet, on its way through the door, or on the peg. */
export type FourthBagIs = "away" | "comes" | "hangs";

export interface BagsAtDoorProps {
  /** Three bags fall on the knob as this page opens. Without it they hang there. */
  fall: boolean;
  fourth: FourthBagIs;
  clock: TalkClock;
}

/** The bags of mango at the Learner's own door, in the coordinates of the gecko's small wall. */
export function BagsAtDoor({ fall, fourth, clock }: BagsAtDoorProps) {
  const clip = useId();
  const fallen = useTimeOf(fall, fallTime, clock);
  const come = useTimeOf(fourth === "comes", comeTime, clock);
  const four = fourthAt(fourth === "away" ? 0 : come);
  const edge = doorFrom + four.open * handBreadth;
  return (
    <svg
      aria-hidden="true"
      data-slot="bags-at-door"
      data-fourth={fourth}
      viewBox="0 0 342 262"
      className="absolute inset-0 size-full overflow-visible"
    >
      {four.open > 0 && (
        <>
          <path
            data-part="gap"
            d={`M${doorFrom} 238V90Q${doorFrom} 86 ${doorFrom + 4} 86H${edge}V238Z`}
            className="fill-(--gap) [--gap:var(--street-day,#fbe7b0)var(--street-night,#d9b877)]"
          />
          <circle
            cx={knob[0]}
            cy={knob[1]}
            r={5}
            className="fill-(--door) [--door:var(--street-day,#506e98)var(--street-night,#35557a)]"
          />
          <clipPath id={clip}>
            <rect x={0} y={0} width={edge} height={262} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            <BagOnLoop
              from={hookOf(four)}
              at={[0, 0]}
              bag={{ above: 0, swing: four.swing }}
              part="fourth-bag"
            />
          </g>
        </>
      )}
      <g transform={`translate(${fine(four.open * handBreadth * 0.8)} 0)`}>
        {bagsAt(fallen).map((bag, i) => {
          const at = threeOnKnob[i];
          return at && <BagOnLoop key={at[0]} from={knob} at={at} bag={bag} part="bag" />;
        })}
        <circle
          cx={knob[0]}
          cy={knob[1]}
          r={4}
          className="fill-(--knob) [--knob:var(--street-day,#ffd76a)var(--street-night,#e9c874)]"
        />
      </g>
    </svg>
  );
}

interface BagOnLoopProps {
  /** What it hangs on. */
  from: Point;
  at: Point;
  bag: HangingBag;
  part: string;
}

function BagOnLoop({
  from: [hookX, hookY],
  at: [x, y],
  bag: { above, swing },
  part,
}: BagOnLoopProps) {
  return (
    <g
      data-part={part}
      transform={`translate(${fine(hookX)} ${fine(hookY - above)}) rotate(${fine(swing)})`}
    >
      <path
        d={`M${x - 3} ${y + 13}L0 0L${x + 3} ${y + 13}`}
        fill="none"
        stroke="#a3bfd8"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g transform={`translate(${x} ${y + 62}) scale(.85)`}>
        <MangoBag />
      </g>
    </g>
  );
}

/** The ms since it began, drawn with each frame. Whoever doesn't let it play finds its end. */
function useTimeOf(plays: boolean, length: number, clock: TalkClock): number {
  const [time, setTime] = useState(() => (plays && !clock.reduced() ? 0 : length));
  useLayoutEffect(() => setTime(plays && !clock.reduced() ? 0 : length), [clock, length, plays]);
  useEffect(() => {
    if (!plays || clock.reduced()) return undefined;
    let passed = 0;
    let last = clock.now();
    const stop = eachFrame(clock, () => {
      const now = clock.now();
      passed = Math.min(length, passed + Math.min(longestFrame, now - last));
      last = now;
      setTime(passed);
      if (passed === length) stop();
    });
    return stop;
  }, [clock, length, plays]);
  return time;
}

const longestFrame = 50;
const doorFrom = 257;
const handBreadth = 10;

function fine(value: number): number {
  return Number(value.toFixed(2));
}
