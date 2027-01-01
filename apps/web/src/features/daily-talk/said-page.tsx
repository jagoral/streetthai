import type { LineWord, WordLine } from "@streetthai/content";
import { useState } from "react";
import type { WordRow } from "./fit-words.ts";
import { LinePlay } from "./line-play.tsx";
import { TalkFoot } from "./talk-foot.tsx";
import { GroundText, TalkGround } from "./talk-screen.tsx";
import type { TalkVoice } from "./talk-voice.ts";
import { TalkWords } from "./talk-words.tsx";
import { useLineVoice, type LineEnd } from "./use-line-voice.ts";
import { useSpokenParts } from "./use-spoken-parts.ts";

export type SaidPageEvent =
  /** The voice has said the line, or could not. The page waits all the same. */
  | ({ readonly type: "heard" } & LineEnd)
  /** The Learner tapped a word that they missed, and has heard it. `word` is its place in the line. */
  | { readonly type: "missed"; readonly word: number }
  | { readonly type: "go" };

export interface SaidPageProps {
  /** The line that the Learner has just said. Another line opens the page anew. */
  line: WordLine;
  meaning: string;
  voice: TalkVoice;
  /** Where the sense breaks a long line: the places of the words of each row. */
  rows?: readonly WordRow[] | undefined;
  onEvent: (event: SaidPageEvent) => void;
}

/**
 * How a line sounds that the Learner has just said: the dots of their time bend into its tone lines while the voice
 * says it. It waits for them, and they can say which word they missed. It is the ground and the foot of a `TalkScreen`.
 */
export function SaidPage(props: SaidPageProps) {
  return <OpenPage key={props.line.clip?.url ?? props.line.thai} {...props} />;
}

function OpenPage({ line, meaning, voice, rows, onEvent }: SaidPageProps) {
  const [first] = useState(() => [{ line, speed: "usual" } as const]);
  const said = useLineVoice({
    line,
    voice,
    first,
    isHushed: false,
    onOver: (end) => onEvent({ type: "heard", ...end }),
  });
  const parts = useSpokenParts(voice);

  function miss({ from, syllables }: LineWord, word: number) {
    said.stop();
    parts.say([{ line, from, to: from + syllables.length }], () =>
      onEvent({ type: "missed", word }),
    );
  }

  return (
    <>
      <TalkGround>
        <GroundText
          over="It sounds like this:"
          size="line"
          beside={
            !voice.isOff && (
              <LinePlay isPlaying={said.isPlaying} onPress={said.toggle} surface="ground" />
            )
          }
        >
          {meaning}
        </GroundText>
        <p className="text-ui-lead text-muted-foreground">Tap a word that you missed.</p>
        <TalkWords
          line={line}
          ride={said.ride}
          largest={40}
          rows={rows}
          hasMeanings
          arrived={said.arrived}
          dotsFrom={strokesMiddle}
          sounding={parts.sounding?.from}
          onWord={miss}
        />
        {said.hasFailed && <NoSound />}
      </TalkGround>
      <TalkFoot
        form="step"
        go="Go on"
        onEvent={() => {
          said.stop();
          parts.stop();
          onEvent({ type: "go" });
        }}
      />
    </>
  );
}

/** Says that a clip did not play, and that the words say the same. */
export function NoSound() {
  return (
    <p role="status" className="text-ui-note text-muted-foreground">
      No sound right now. Read it.
    </p>
  );
}

/** Where the row of dots starts from, in px: about the middle of the tone lines. */
const strokesMiddle = 90;
