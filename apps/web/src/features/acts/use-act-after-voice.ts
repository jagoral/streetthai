import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useState } from "react";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import { useAfter } from "../daily-talk/use-after.ts";
import type { Act, TableEvent } from "./acts.ts";

/** The one word of somebody else's line that is acted, and the picture that does it. */
export interface Answering {
  readonly act: Act;
  readonly tell: (event: TableEvent) => void;
}

export interface ActAfterVoiceOptions {
  /** Missing where nobody acts. */
  answering: Answering | undefined;
  voice: TalkVoice;
  /** The Learner speaks now, or has spoken. */
  isHushed: boolean;
  /** Any voice of the page sounds, such as one of two lines that the Learner hears before they choose. */
  isVoiceHeard?: boolean;
}

export interface ActAfterVoice {
  /** The voice for whoever says the line, so that a movement ends as soon as it sounds again. */
  readonly voice: TalkVoice;
  /** What was asked for is over, however it ended. */
  readonly onOver: () => void;
}

/**
 * Somebody speaks and everything stands still, and then one word of it is acted, once. Whoever speaks before that finds
 * it done. With less motion it stands there from the start, so nothing changes under a voice.
 */
export function useActAfterVoice({
  answering,
  voice,
  isHushed,
  isVoiceHeard = false,
}: ActAfterVoiceOptions): ActAfterVoice {
  const { clock, onSound } = voice;
  const [step, setStep] = useState<"waits" | "heard" | "acted">("waits");

  function act() {
    if (step === "acted") return;
    setStep("acted");
    answering?.tell({ type: "answer", act: answering.act });
  }

  function rest() {
    answering?.tell({ type: "rest" });
  }

  const onOpen = useEffectEvent(() => {
    if (clock.reduced()) act();
  });
  useLayoutEffect(() => onOpen(), []);

  const onHush = useEffectEvent(() => {
    act();
    rest();
  });
  useEffect(() => {
    if (isHushed) onHush();
  }, [isHushed]);

  const onOtherVoice = useEffectEvent(() => {
    if (!isHushed) rest();
  });
  useEffect(() => {
    if (isVoiceHeard) onOtherVoice();
  }, [isVoiceHeard]);

  const canAct = answering !== undefined && step === "heard" && !isHushed && !isVoiceHeard;
  useAfter(clock, canAct ? pauseAfterVoice : undefined, act);

  const onSounding = useEffectEvent((isSounding: boolean) => {
    onSound?.(isSounding);
    if (!isSounding) return;
    rest();
    setStep((now) => (now === "heard" ? "waits" : now));
  });
  return {
    voice: useMemo(() => ({ ...voice, onSound: (is: boolean) => onSounding(is) }), [voice]),
    onOver: () => setStep((now) => (now === "waits" ? "heard" : now)),
  };
}

const pauseAfterVoice = 240;
