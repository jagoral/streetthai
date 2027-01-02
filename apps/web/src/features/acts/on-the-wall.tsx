import { useMemo, useState } from "react";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import type { FloorAct } from "./floor/floor-acts.ts";
import { OnTheFloor } from "./floor/on-the-floor.tsx";
import { GeckoInTrouble, type GeckoInTroubleProps } from "./gecko-in-trouble.tsx";
import type { Trouble } from "./gecko-trouble.ts";

export interface OnTheWallProps extends Pick<GeckoInTroubleProps, "onMood"> {
  trouble: Trouble | undefined;
  floor: FloorAct | undefined;
  clock: TalkClock;
  /** Somebody speaks now, so everything stands still and goes on after it. */
  isVoiceHeard: () => boolean;
}

/** All that moves by itself on the gecko's wall on *Today*. It loads after the page, which is whole without it. */
export function OnTheWall({ trouble, floor, clock, isVoiceHeard, onMood }: OnTheWallProps) {
  const quiet = useMemo(() => quietClock(clock, isVoiceHeard), [clock, isVoiceHeard]);
  const [isGeckoDone, setIsGeckoDone] = useState(trouble === undefined);
  const canStart = isGeckoDone || floor === "tortoise-sets-off";
  return (
    <>
      {trouble !== undefined && (
        <GeckoInTrouble
          trouble={trouble}
          clock={quiet}
          onMood={onMood}
          onOver={() => setIsGeckoDone(true)}
        />
      )}
      {floor !== undefined && canStart && <OnTheFloor act={floor} clock={quiet} />}
    </>
  );
}

/** A clock that stands while a voice sounds. */
function quietClock(clock: TalkClock, isVoiceHeard: () => boolean): TalkClock {
  let last = clock.now();
  let passed = 0;
  return {
    reduced: () => clock.reduced(),
    nextFrame: (draw) => clock.nextFrame(draw),
    now() {
      const now = clock.now();
      if (!isVoiceHeard()) passed += now - last;
      last = now;
      return passed;
    },
  };
}
