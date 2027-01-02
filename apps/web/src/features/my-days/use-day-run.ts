import { lineWords, type LineWord, type TalkLine } from "@streetthai/content";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SayEvent } from "../daily-talk/hold-to-say.tsx";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import { useLineVoice, type LineVoice } from "../daily-talk/use-line-voice.ts";
import { useSpokenParts } from "../daily-talk/use-spoken-parts.ts";
import { noteReturn } from "../days/day-return.ts";
import { useLearnerLinesStore } from "../lines/use-learner-lines.tsx";
import { useDaysVoice, useMyDays } from "./my-days.ts";

/** How far somebody is with one day. */
export interface DayRun {
  /** Whether the Thai stands there. Before that the page has nothing of it. */
  readonly isOpen: boolean;
  /** The first word, once somebody asked for it and until the whole line stands there. */
  readonly firstWord: LineWord | undefined;
  readonly turn: "ready" | "speaking" | "tooShort";
  /** Whether the voice says the line, or is about to. */
  readonly isSounding: boolean;
  readonly voice: LineVoice;
  readonly hearSay: (event: SayEvent) => void;
  /** Shows the first word and says it, and again each time. */
  readonly helpOut: () => void;
  /** Shows the line and says it. It never counts. */
  readonly hear: () => void;
  readonly hearSlower: () => void;
  readonly stop: () => void;
}

/** Whether somebody speaks on the page of a day, and whether its line was heard before. */
export type DayVoice = "nothing" | "sounds" | "over";

export interface VoiceOfPage {
  /** For every line of the page. */
  readonly voice: TalkVoice;
  /** Whether any of them sounds. */
  readonly isLoud: boolean;
}

export function useVoiceOfPage(): VoiceOfPage {
  const usual = useDaysVoice();
  const [isLoud, setIsLoud] = useState(false);
  const voice = useMemo(() => ({ ...usual, onSound: setIsLoud }), [usual]);
  return { voice, isLoud };
}

/** Tells the picture of the day about the voices, which belong to the words. */
export function useTellVoice(
  { isOpen, isSounding, turn }: Pick<DayRun, "isOpen" | "isSounding" | "turn">,
  isLoud: boolean,
  onVoice: (heard: DayVoice) => void,
): void {
  const isBusy = isLoud || isSounding || turn === "speaking";
  const heard = isBusy ? "sounds" : isOpen ? "over" : "nothing";
  useEffect(() => onVoice(heard), [heard, onVoice]);
}

export interface DayRunOptions {
  line: TalkLine;
  voice: TalkVoice;
  /** Opens with the line, as after "Hear it" in the list. */
  isHeardAtOnce: boolean;
}

/** One day said again from memory. The first time in which the whole line was said counts as a return of it. */
export function useDayRun({ line, voice, isHeardAtOnce }: DayRunOptions): DayRun {
  const { diary, memory } = useMyDays();
  const learnerLines = useLearnerLinesStore();
  const { id, spoken } = line;
  const [isOpen, setIsOpen] = useState(isHeardAtOnce);
  const [turn, setTurn] = useState<DayRun["turn"]>("ready");
  const [firstWord, setFirstWord] = useState<LineWord>();
  const [asked, setAsked] = useState<Asked>({ times: isHeardAtOnce ? 1 : 0, speed: "usual" });
  const [over, setOver] = useState(0);
  const begun = useRef(0);
  const parts = useSpokenParts(voice);
  const isSpeaking = turn === "speaking";
  const isSounding = asked.times > over;
  const said = useLineVoice({
    line: spoken,
    voice,
    first: nothing,
    isHushed: isSpeaking,
    onOver: () => setOver(begun.current),
  });
  const { say, stop: stopVoice } = said;

  useEffect(() => {
    if (asked.times === begun.current) return;
    begun.current = asked.times;
    learnerLines.note(id);
    say([{ line: spoken, speed: asked.speed }]);
  }, [asked, id, learnerLines, say, spoken]);

  const open = useCallback(
    (speed: Asked["speed"] = "usual") => {
      parts.stop();
      setIsOpen(true);
      setTurn("ready");
      setAsked(({ times }) => ({ times: times + 1, speed }));
    },
    [parts],
  );

  function count() {
    if (isOpen) return;
    noteReturn(memory, { line: id, today: diary.today(), hadHelp: firstWord !== undefined });
    learnerLines.refresh();
  }

  return {
    isOpen,
    firstWord: isOpen ? undefined : firstWord,
    turn,
    isSounding,
    voice: said,
    hearSay({ type }) {
      switch (type) {
        case "began":
          parts.stop();
          setTurn("speaking");
          return;
        case "said":
          count();
          open();
          return;
        case "unsaid":
          open();
          return;
        case "tooShort":
          setTurn("tooShort");
          return;
        case "readyAgain":
          setTurn("ready");
      }
    },
    helpOut() {
      const [first] = lineWords(spoken);
      if (first === undefined) return;
      setFirstWord(first);
      setTurn("ready");
      parts.say([{ line: spoken, from: first.from, to: first.from + first.syllables.length }]);
    },
    hear: () => open(),
    hearSlower: () => open("slow"),
    stop() {
      begun.current = asked.times;
      stopVoice();
      setOver(asked.times);
    },
  };
}

interface Asked {
  /** How often the voice was asked for the line. It sounds until the last time is over, whatever comes of an earlier one. */
  readonly times: number;
  readonly speed: "usual" | "slow";
}

const nothing = [] as const;
