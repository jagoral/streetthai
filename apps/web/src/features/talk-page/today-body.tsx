import type { Minutes } from "@streetthai/talk";
import { QuietButton } from "../daily-talk/quiet-button.tsx";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { SoundMissing } from "./done-body.tsx";
import { inSentence } from "../daily-talk/talk-text.ts";
import type { HowToBegin, Talk } from "./use-talk.ts";

export interface TodayBodyProps {
  talk: Talk;
  isSoundMissing: boolean;
  /** `isNew` is false when somebody goes on where they left. */
  onOpen: (isNew: boolean) => void;
}

/** Before the talk: what stayed open, and one button that answers it. A talk that was left goes on from here. */
export function TodayBody({ talk, isSoundMissing, onOpen }: TodayBodyProps) {
  const { today, minutes, moment, lines, voice, begin } = talk;
  const isOneMoreLeft = today.state === "done" && moment !== undefined && moment.kind !== "done";
  const first: Minutes = today.away === "three-weeks" ? 1 : minutes;

  function start(length: Minutes, how: HowToBegin = "evening") {
    const goesOn = how !== "anew" && (today.left !== undefined || isOneMoreLeft);
    begin(length, how, () => onOpen(!goesOn));
  }

  if (today.left !== undefined || isOneMoreLeft) {
    const { to, minutes: left = 1 } = today.left ?? {};
    return (
      <>
        <TalkGround>
          <GroundText size="question">
            {to === undefined
              ? "You were in the middle of a talk."
              : `You were with ${inSentence(to.name)}.`}
          </GroundText>
          {isSoundMissing && <SoundMissing />}
        </TalkGround>
        <TalkFoot
          form="step"
          go={`Go on, ${minutesIn(left)}`}
          other={isOneMoreLeft ? undefined : "Begin this evening again"}
          onEvent={({ type }) => {
            if (isOneMoreLeft) start(minutes, "one more");
            else start(minutes, type === "go" ? "evening" : "anew");
          }}
        />
      </>
    );
  }

  const isDone = today.state === "done";
  const isAwayForLong = today.away === "three-weeks";
  const said = today.open?.said && lines.find(today.open.said, voice)?.meaning;
  return (
    <>
      <TalkGround>
        <GroundText over={over()} size="question">
          {isAwayForLong
            ? "Somebody on your street is waving at you."
            : (today.open?.question ?? "Somebody on your street would like to say hello.")}
        </GroundText>
        {!isDone && (
          <div className="grid grid-cols-2 gap-2.5 pt-3">
            {lengths
              .filter((length) => length !== first)
              .map((length) => (
                <QuietButton key={length} onPress={() => start(length)}>
                  {minutesIn(length)}
                </QuietButton>
              ))}
          </div>
        )}
        {isSoundMissing && <SoundMissing />}
      </TalkGround>
      <TalkFoot
        form="step"
        go={isDone ? "One more talk now" : `Start, ${minutesIn(first)}`}
        onEvent={() => start(isDone ? minutes : first, isDone ? "one more" : "evening")}
      />
    </>
  );

  function over() {
    if (isDone) return "Done for now.";
    if (today.open === undefined || isAwayForLong) return undefined;
    return (
      <>
        {today.away === undefined ? today.open.last : today.open.recap}
        {said !== undefined && said !== "" && <span className="block text-foreground">{said}</span>}
      </>
    );
  }
}

function minutesIn(minutes: number): string {
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}

const lengths: readonly Minutes[] = [1, 3, 6];
