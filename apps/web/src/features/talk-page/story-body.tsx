import type { MomentOf } from "@streetthai/talk";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { hasCard, HeardCard } from "./heard-card.tsx";
import { EnvelopeWords, OnePiece, PiecesInTheDark } from "./night.tsx";
import { useTalkNow } from "./talk-now.ts";
import { storyWords } from "./turn-words.ts";

export interface StoryBodyProps {
  moment: MomentOf<"story">;
  onHearWhole: (talk: string) => void;
}

/** What happens in the street, and the next thing that the Learner does in it. */
export function StoryBody({ moment, onHearWhole }: StoryBodyProps) {
  const { send, shot } = useTalkNow();
  const { held, goOn, go = "Go on", told, at } = moment;
  const { shows } = shot.direction;
  const isNight = shows === "pieces" || shows === "one-piece";
  const other = held === undefined ? undefined : "Hear it all once more";
  return (
    <>
      <TalkGround {...(!isNight && hasCard(told) && { card: <HeardCard at={at} told={told} /> })}>
        {shows === "pieces" ? (
          <PiecesInTheDark told={told} />
        ) : shows === "one-piece" ? (
          <OnePiece told={told} />
        ) : shows === "envelope" ? (
          <EnvelopeWords told={told} />
        ) : (
          <StoryText told={told} />
        )}
      </TalkGround>
      <TalkFoot
        form="step"
        go={go}
        other={other}
        onEvent={({ type }) => {
          if (type === "other" && held !== undefined) onHearWhole(held);
          else send(goOn);
        }}
      />
    </>
  );
}

interface StoryTextProps {
  told: MomentOf<"story">["told"];
}

function StoryText({ told }: StoryTextProps) {
  const { over, large, after, notes } = storyWords(told);
  const voice = told.find((one) => one.is !== "sentence");
  return (
    <>
      {large !== undefined ? (
        <GroundText over={over} size="question">
          {large}
        </GroundText>
      ) : (
        <h1 className="sr-only">{voice?.who.name}</h1>
      )}
      {after.length > 0 && (
        <p className="text-ui-lead text-balance text-muted-foreground">{after.join(" ")}</p>
      )}
      {notes.length > 0 && (
        <p className="text-ui-note text-balance text-muted-foreground">{notes.join(" ")}</p>
      )}
    </>
  );
}
