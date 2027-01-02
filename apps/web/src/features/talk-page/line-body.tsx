import type { LineMoment, Speaker } from "@streetthai/talk";
import { LetterNote } from "../daily-talk/letter-note.tsx";
import { SaidPage } from "../daily-talk/said-page.tsx";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { WordPair } from "../daily-talk/word-pair.tsx";
import { rowsOfLines } from "./stage-directions.ts";
import { lineOf, useTalkNow } from "./talk-now.ts";
import { labelsOfPair, storyWords } from "./turn-words.ts";

export interface LineBodyProps {
  moment: LineMoment;
}

/** The line of the Learner on a page of its own: with its tones, or beside the one that somebody mixed up with it. */
export function LineBody({ moment }: LineBodyProps) {
  const { talk, voice, lettersTold, send, onHeard, actingOf, picturedIn, moved, choseInstead } =
    useTalkNow();
  if (moment.pair !== undefined) return <PairBody moment={moment} pair={moment.pair} />;
  const said = lineOf(talk, moment.clip, moment.means);
  const acting = actingOf(moment.clip.line, said.line);
  return (
    <SaidPage
      {...said}
      over={choseInstead && <ThatDidNotFit meaning={lineOf(talk, choseInstead).meaning} />}
      voice={voice}
      rows={rowsOfLines[moment.clip.line]}
      acting={acting}
      moved={moved}
      pictured={acting === undefined ? picturedIn(moment.clip.line, said.line) : undefined}
      onEvent={(event) => {
        if (event.type === "heard") onHeard(event);
        else send(event.type === "go" ? moment.goOn : { ...moment.missed, word: event.word });
      }}
    >
      <LetterNote key={moment.at} line={said.line} told={lettersTold} />
    </SaidPage>
  );
}

interface ThatDidNotFitProps {
  meaning: string;
}

function ThatDidNotFit({ meaning }: ThatDidNotFitProps) {
  return <span role="status">Not quite. You chose “{meaning}” Here you say:</span>;
}

interface PairBodyProps extends LineBodyProps {
  pair: NonNullable<LineMoment["pair"]>;
}

function PairBody({ moment, pair }: PairBodyProps) {
  const { talk, voice, send, onHeard } = useTalkNow();
  const isPlate = moment.clip.line.startsWith("order-") || moment.clip.line.startsWith("word-");
  const labels = labelsOfPair(pair.who, isPlate);
  const { over, large, after } = storyWords(moment.told);
  const { tellAfterAll, goOn, go = "Go on" } = moment;
  return (
    <>
      <TalkGround>
        <WordPair
          theirs={{ label: labels.theirs, line: lineOf(talk, pair.clip).line }}
          own={{ label: labels.own, line: lineOf(talk, moment.clip).line }}
          voice={voice}
          onHeard={() => onHeard()}
        />
        {large !== undefined && (
          <GroundText over={over} size="question">
            {large}
          </GroundText>
        )}
        {after.length > 0 && (
          <p className="text-ui-lead text-balance text-muted-foreground">{after.join(" ")}</p>
        )}
      </TalkGround>
      <TalkFoot
        form="step"
        go={tellAfterAll === undefined ? go : tellAfterAllWords(pair.who.pronoun)}
        other={tellAfterAll === undefined ? undefined : go}
        onEvent={({ type }) =>
          send(tellAfterAll !== undefined && type === "go" ? tellAfterAll : goOn)
        }
      />
    </>
  );
}

function tellAfterAllWords(pronoun: Speaker["pronoun"]): string {
  return `Tell ${pronoun} after all`;
}
