import type { ErrandCard, MomentOf } from "@streetthai/talk";
import { cn } from "../../lib/utils.ts";
import { actionClassName } from "../../components/action-class.ts";
import { answerEdge, heardType } from "../daily-talk/talk-classes.ts";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { QuietButton } from "../daily-talk/quiet-button.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { lineOf, useStage } from "./stage.ts";
import { useClipOnTap } from "./use-clip-on-tap.ts";

export interface DoneBodyProps {
  moment: MomentOf<"done">;
  /** Three sounds in a row did not come. */
  isSoundMissing: boolean;
  onHearWhole: (talk: string) => void;
  onOneMore: () => void;
  onLeave: () => void;
}

/** *Today* after the talk: what the gecko makes of it, and the question that stays open. */
export function DoneBody({
  moment,
  isSoundMissing,
  onHearWhole,
  onOneMore,
  onLeave,
}: DoneBodyProps) {
  const { gecko, done, question, held } = moment;
  const { errand } = useStage().talk.today;
  const said = ["Done for now.", ...(done === undefined ? [] : [done])].join(" ");
  return (
    <>
      <TalkGround card={gecko !== undefined && <GeckoCard>{gecko}</GeckoCard>}>
        <GroundText over={question === undefined ? undefined : said} size="question">
          {question ?? said}
        </GroundText>
        {errand !== undefined && <Errand {...errand} />}
        {held !== undefined && (
          <QuietButton onPress={() => onHearWhole(held)} className="w-fit">
            Hear it all once more
          </QuietButton>
        )}
        {isSoundMissing && <SoundMissing />}
      </TalkGround>
      <div
        data-slot="talk-foot"
        className="grid shrink-0 gap-2.5 px-6 pt-2 pb-[max(40px,env(safe-area-inset-bottom,0px))] compact:pb-8 lg:mx-auto lg:w-full lg:max-w-125"
      >
        <button
          type="button"
          onClick={onOneMore}
          className={cn(actionClassName, answerEdge, "bg-card text-card-foreground")}
        >
          One more talk now
        </button>
        <button
          type="button"
          onClick={onLeave}
          className="min-h-11 text-ui-lead text-muted-foreground touch-control"
        >
          Close
        </button>
      </div>
    </>
  );
}

/** A line that the Learner has said already, for their real life tomorrow. */
function Errand({ line: id, words }: ErrandCard) {
  const { talk, voice } = useStage();
  const { line, meaning } = lineOf(talk, { line: id, voice: talk.voice });
  const { isPlaying, toggle } = useClipOnTap(voice, line);
  return (
    <div className="flex items-center gap-3 pt-3">
      <p className="min-w-0 flex-1 text-ui-lead text-balance">
        <span className="block text-muted-foreground">{words}</span>
        {meaning}
      </p>
      {!voice.isOff && <LinePlay isPlaying={isPlaying} onPress={toggle} surface="ground" />}
    </div>
  );
}

interface GeckoCardProps {
  children: string;
}

function GeckoCard({ children }: GeckoCardProps) {
  return (
    <p
      tabIndex={-1}
      data-slot="speaker-card"
      className={cn(
        heardType,
        "mx-3 rounded-[26px] bg-card px-4 py-4 text-balance text-card-foreground outline-none",
      )}
    >
      <span className="sr-only">The gecko says: </span>
      {children}
    </p>
  );
}

export function SoundMissing() {
  return (
    <p role="status" className="text-ui-note text-balance">
      The sounds of this talk are missing. They load when you are online.
    </p>
  );
}
