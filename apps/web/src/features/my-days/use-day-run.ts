import { lineWords, type LineWord, type TalkLine } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SayEvent } from "../daily-talk/hold-to-say.tsx";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import { useLineVoice, type LineVoice } from "../daily-talk/use-line-voice.ts";
import { useSpokenParts } from "../daily-talk/use-spoken-parts.ts";
import { noteReturn } from "../days/day-return.ts";
import { useLearnerLinesStore } from "../lines/use-learner-lines.tsx";
import { useMyDays } from "./my-days.ts";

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
  const [isSounding, setIsSounding] = useState(isHeardAtOnce);
  const hasBegun = useRef(false);
  const parts = useSpokenParts(voice);
  const isSpeaking = turn === "speaking";
  const said = useLineVoice({
    line: spoken,
    voice,
    first: nothing,
    isHushed: isSpeaking,
    onOver: () => setIsSounding(isHeardAtOnce && !hasBegun.current),
  });
  const { say, stop: stopVoice } = said;

  useEffect(() => {
    if (asked.times === 0) return;
    hasBegun.current = true;
    say([{ line: spoken, speed: asked.speed }]);
  }, [asked, say, spoken]);

  const open = useCallback(
    (speed: Asked["speed"] = "usual") => {
      parts.stop();
      setIsOpen(true);
      setTurn("ready");
      setIsSounding(true);
      setAsked(({ times }) => ({ times: times + 1, speed }));
      learnerLines.note(id);
    },
    [id, learnerLines, parts],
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
          setAsked(({ speed }) => ({ times: 0, speed }));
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
      stopVoice();
      setIsSounding(false);
    },
  };
}

interface Asked {
  readonly times: number;
  readonly speed: "usual" | "slow";
}

const nothing = [] as const;
