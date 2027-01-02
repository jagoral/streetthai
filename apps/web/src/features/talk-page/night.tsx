import { lineWords, type WordLine } from "@streetthai/content";
import type { Told, ToldOwnWord, ToldVoice } from "@streetthai/talk";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { lineOfWords } from "../daily-talk/line-part.ts";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { GroundText } from "../daily-talk/talk-screen.tsx";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { lineType } from "../daily-talk/talk-classes.ts";
import { useSpokenParts } from "../daily-talk/use-spoken-parts.ts";
import { lineOf, useStage } from "./stage.ts";
import { startingLarge } from "./talk-world.ts";
import { sentencesOf, voicesOf } from "./turn-words.ts";
import { useAfter } from "./use-after.ts";

export interface NightProps {
  told: readonly Told[];
}

/** Somebody talks in the dark. Each piece is heard first, and its words come a second later. */
export function PiecesInTheDark({ told }: NightProps) {
  const { voice } = useStage();
  const pieces = told.flatMap((one, place) => {
    if (one.is !== "voice") return [];
    const next = told[place + 1];
    return [{ said: one, follows: next?.is === "sentence" ? next.text : undefined }];
  });
  const [known, setKnown] = useState(voice.isOff ? pieces.length : 0);
  const first = told.findIndex(({ is }) => is === "voice");
  const over = sentencesOf(first < 0 ? told : told.slice(0, first)).join(" ");
  return (
    <>
      <GroundText size="question">{over}</GroundText>
      <ul className="flex flex-col gap-3 pt-1">
        {pieces.map(({ said, follows }, place) => (
          <li key={said.clip.line}>
            <PieceInTheDark
              said={said}
              follows={follows}
              isNext={place === known}
              isKnown={place < known}
              onKnown={() => setKnown((now) => Math.max(now, place + 1))}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

interface PieceProps {
  said: ToldVoice;
  follows: string | undefined;
  /** It is this one's turn to be heard. */
  isNext: boolean;
  isKnown: boolean;
  onKnown: () => void;
}

function PieceInTheDark({ said, follows, isNext, isKnown, onKnown }: PieceProps) {
  return isNext || isKnown ? (
    <HeardPiece said={said} follows={follows} isKnown={isKnown} onKnown={onKnown} />
  ) : (
    <div aria-hidden="true" className="h-14" />
  );
}

function HeardPiece({ said, follows, isKnown, onKnown }: Omit<PieceProps, "isNext">) {
  const { voice } = useStage();
  const [isOver, setIsOver] = useState(false);
  const { line, meaning, isPlaying, toggle } = useVoiceAtNight(said, () => setIsOver(true));
  useAfter(voice.clock, isOver && !isKnown ? wordsAfterVoice : undefined, onKnown);
  return (
    <div className="flex min-h-14 items-center gap-3">
      <div className="min-w-0 flex-1" aria-live="polite">
        {isKnown && (
          <div className="animate-meaning-in">
            <p className="text-[calc(9px+0.5625rem)]/[1.3] font-medium">
              {startingLarge(meaning.replace(/[.!]$/, ""))}
            </p>
            {voice.isWritten && <TalkWords line={line} largest={22} least={16} />}
            <p className="text-ui-note text-muted-foreground">{follows}</p>
          </div>
        )}
      </div>
      {!voice.isOff && <LinePlay isPlaying={isPlaying} onPress={toggle} surface="card" />}
    </div>
  );
}

interface VoiceAtNight {
  /** Without its polite word. */
  readonly line: WordLine;
  readonly meaning: string;
  readonly isPlaying: boolean;
  readonly toggle: () => void;
}

function useVoiceAtNight(said: ToldVoice, onOver: () => void): VoiceAtNight {
  const { talk, voice, onHeard } = useStage();
  const { line, meaning } = useMemo(() => lineOf(talk, said.clip), [said, talk]);
  const words = useMemo(() => lineWords(line).filter((word) => !word.isParticle), [line]);
  const last = words.at(-1);
  const to = last === undefined ? line.syllables.length : last.from + last.syllables.length;
  const { sounding, say, stop } = useSpokenParts(voice);
  const report = useRef({ onOver, onHeard });
  useEffect(() => {
    report.current = { onOver, onHeard };
  });
  const speak = useCallback(
    () =>
      say([{ line, from: 0, to }], () => {
        report.current.onHeard();
        report.current.onOver();
      }),
    [line, say, to],
  );
  useEffect(() => {
    speak();
  }, [speak]);
  const isPlaying = sounding !== undefined;
  return {
    line: useMemo(() => lineOfWords(line, words), [line, words]),
    meaning,
    isPlaying,
    toggle: isPlaying ? stop : speak,
  };
}

/** What the Learner told one person, out of the dark. It stands there in its tones. */
export function OnePiece({ told }: NightProps) {
  const said = voicesOf(told).at(-1);
  const ownWord = told.find((one) => one.is === "own-word");
  const sentences = sentencesOf(told);
  const large = sentences.at(-1);
  return (
    <>
      {said !== undefined && <PieceWithTones said={said} />}
      {said === undefined && ownWord !== undefined && <OwnPiece said={ownWord} />}
      {sentences.length > 1 && (
        <p className="text-ui-lead text-muted-foreground">{sentences.slice(0, -1).join(" ")}</p>
      )}
      {large !== undefined && <GroundText size="question">{large}</GroundText>}
    </>
  );
}

interface OwnPieceProps {
  said: ToldOwnWord;
}

function OwnPiece({ said: { words } }: OwnPieceProps) {
  return <p className={lineType}>{startingLarge(words)}.</p>;
}

interface PieceWithTonesProps {
  said: ToldVoice;
}

function PieceWithTones({ said }: PieceWithTonesProps) {
  const { voice } = useStage();
  const { line, meaning, isPlaying, toggle } = useVoiceAtNight(said, ignore);
  return (
    <div className="pb-4">
      <TalkWords line={line} largest={46} />
      <div className="flex items-center gap-3 pt-2">
        <p className="min-w-0 flex-1 text-ui-lead text-muted-foreground">{meaning}</p>
        {!voice.isOff && <LinePlay isPlaying={isPlaying} onPress={toggle} surface="card" />}
      </div>
    </div>
  );
}

/** What came out of the envelope. The card with the name lies on the picture. */
export function EnvelopeWords({ told }: NightProps) {
  const [, second = ""] = sentencesOf(told);
  const { large, after } = firstSentence(second);
  return (
    <>
      <GroundText size="question">{large}</GroundText>
      {after !== "" && <p className="text-ui-lead text-balance text-muted-foreground">{after}</p>}
    </>
  );
}

/** The Learner's own card, with the name that they wrote some evenings ago. */
export function EnvelopeCard({ told }: NightProps) {
  const [first = ""] = sentencesOf(told);
  const { large, after } = firstSentence(first);
  return (
    <div className="absolute top-1/2 left-1/2 w-52 -translate-x-1/2 -translate-y-1/4 rotate-3 rounded-lg bg-[#fffdf6] px-5 py-4 text-center text-[#112d4e] shadow-[0_6px_18px_#0003]">
      <p className="text-ui-note text-balance">{large}</p>
      <p className={lineType}>{startingLarge(after.replace(/\.$/, ""))}</p>
    </div>
  );
}

function firstSentence(text: string): { readonly large: string; readonly after: string } {
  const end = text.search(/[.?!] /);
  return end < 0
    ? { large: text, after: "" }
    : { large: text.slice(0, end + 1), after: text.slice(end + 2) };
}

const wordsAfterVoice = 1000;

function ignore(): void {}
