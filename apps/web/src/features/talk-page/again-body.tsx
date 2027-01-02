import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { SoundMissing } from "./sound-missing.tsx";

export interface AgainBodyProps {
  title: string;
  /** Missing while the talk can't be heard. */
  begin: ((onBegun: () => void) => void) | undefined;
  onOpen: () => void;
  onToday: () => void;
}

/** A whole talk that the Learner held once, and the button that begins it. */
export function AgainBody({ title, begin, onOpen, onToday }: AgainBodyProps) {
  return (
    <>
      <TalkGround>
        <GroundText over="A whole talk, once more:" size="question">
          {title}
        </GroundText>
        {begin === undefined && <SoundMissing />}
      </TalkGround>
      <TalkFoot
        form="step"
        go={begin === undefined ? "To the talk of today" : "Start"}
        onEvent={() => (begin === undefined ? onToday() : begin(onOpen))}
      />
    </>
  );
}
