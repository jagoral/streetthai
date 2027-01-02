import type { LineWord, WordLine } from "@streetthai/content";
import type { PicturedWord } from "@streetthai/content/word-pictures";
import { useState, type ReactNode } from "react";
import { LinePictureView } from "../acts/line-picture.tsx";
import { useActsAlong, type Acting } from "../acts/use-acting.ts";
import { useLinePicture, type MovedPictures } from "../acts/use-line-picture.ts";
import type { WordRow } from "./fit-words.ts";
import { LinePlay } from "./line-play.tsx";
import { NoSound } from "./no-sound.tsx";
import { TalkFoot } from "./talk-foot.tsx";
import { GroundText, TalkGround } from "./talk-screen.tsx";
import type { TalkVoice } from "./talk-voice.ts";
import { TalkWords } from "./talk-words.tsx";
import { useLineVoice, type LineEnd } from "./use-line-voice.ts";
import { useSpokenParts } from "./use-spoken-parts.ts";

export type SaidPageEvent =
  /** The voice has said the line, or could not. The page waits all the same. */
  | ({ readonly type: "heard" } & LineEnd)
  /** The Learner would like to say the line once more, with the word that they tapped last. `word` counts from 0. */
  | { readonly type: "again"; readonly word: number }
  /** Show the next screen, and what still sounds here ends with this one. */
  | { readonly type: "go" };

export interface SaidPageProps {
  /** The line that the Learner has just said. Another line opens the page anew. */
  line: WordLine;
  meaning: string;
  /** What stands before the line, where "It sounds like this:" would say too little. */
  over?: ReactNode;
  voice: TalkVoice;
  /** Where the sense breaks a long line: the places of the words of each row. */
  rows?: readonly WordRow[] | undefined;
  /** The picture in which the words of this line act. Without it they only sound. */
  acting?: Acting | undefined;
  /** What stands under the words, such as a `LetterNote`. */
  children?: ReactNode;
  /** The word of this line that has a Moving Picture, where no word acts. */
  pictured?: PicturedWord | undefined;
  /** What has moved by itself in this visit already. */
  moved?: MovedPictures;
  onEvent: (event: SaidPageEvent) => void;
}

/**
 * How a line sounds that the Learner has just said: the dots of their time bend into its tone lines while the voice
 * says it. Then it waits for them. A word that they tap sounds and does what it says, and that counts nothing. It is the
 * ground and the foot of a `TalkScreen`.
 */
export function SaidPage(props: SaidPageProps) {
  return <OpenPage key={props.line.clip?.url ?? props.line.thai} {...props} />;
}

function OpenPage(props: SaidPageProps) {
  const {
    line,
    meaning,
    over = "It sounds like this:",
    voice,
    rows,
    acting,
    pictured,
    moved,
    children,
    onEvent,
  } = props;
  const [first] = useState(() => [{ line, speed: "usual" } as const]);
  const said = useLineVoice({
    line,
    voice,
    first,
    isHushed: false,
    onOver(end) {
      along.end();
      picture.reach();
      onEvent({ type: "heard", ...end });
    },
  });
  const along = useActsAlong({ line, acting, motion: voice.clock, syllable: said.syllable });
  const [ownMoved] = useState(() => new Set<string>());
  const picture = useLinePicture({
    word: pictured,
    moved: moved ?? ownMoved,
    motion: voice.clock,
    syllable: said.syllable,
  });
  const parts = useSpokenParts(voice);
  const [tapped, setTapped] = useState<number>();

  function play() {
    parts.stop();
    if (!said.isPlaying) {
      along.begin();
      picture.begin();
    }
    said.toggle();
  }

  function hear({ from, syllables }: LineWord, word: number) {
    said.stop();
    along.tap(word);
    picture.tap(from);
    parts.say([{ line, from, to: from + syllables.length }]);
    setTapped(word);
  }

  return (
    <>
      <TalkGround>
        <GroundText
          over={over}
          size="line"
          beside={
            !voice.isOff && <LinePlay isPlaying={said.isPlaying} onPress={play} surface="ground" />
          }
        >
          {meaning}
        </GroundText>
        <TalkWords
          line={line}
          ride={said.ride}
          largest={40}
          rows={rows}
          hasMeanings
          arrived={said.arrived}
          dotsFrom={strokesMiddle}
          sounding={parts.sounding?.from}
          onWord={hear}
        />
        <div className="flex items-center gap-4">
          {pictured !== undefined && picture.status !== "none" && (
            <LinePictureView
              picture={picture}
              word={pictured}
              timing={line.clip?.timing}
              className="w-44 shrink-0 compact:w-36 lg:w-64"
            />
          )}
          <p className="text-ui-lead text-balance text-muted-foreground">
            {tip(picture.status === "there" || hasActs(acting), voice)}
          </p>
        </div>
        {said.hasFailed && <NoSound />}
        {children}
      </TalkGround>
      <TalkFoot
        form="step"
        go="Go on"
        before={{
          says: "Say it once more",
          isThere: tapped !== undefined,
          onPress: () => tapped !== undefined && onEvent({ type: "again", word: tapped }),
        }}
        onEvent={() => onEvent({ type: "go" })}
      />
    </>
  );
}

function hasActs(acting: Acting | undefined): boolean {
  return acting?.isThere === true && acting.acts.some((act) => act !== undefined);
}

function tip(doesWhatItSays: boolean, { isOff }: TalkVoice): string {
  if (doesWhatItSays) return "Missed a word? Tap it and see it.";
  return isOff ? "Missed a word? Tap it." : "Missed a word? Tap it to hear it.";
}

const strokesMiddle = 90;
