import { lineWords } from "@streetthai/content";
import type { ReactNode } from "react";
import { NewLine, type NewLineEvent } from "../src/features/daily-talk/new-line.tsx";
import { Place, type PlacePicture } from "../src/features/daily-talk/place.tsx";
import type { PlaceView } from "../src/features/daily-talk/place-view.ts";
import type { TalkPlaceName } from "../src/features/daily-talk/talk-classes.ts";
import { QuietButton } from "../src/features/daily-talk/quiet-button.tsx";
import { SaidPage, type SaidPageEvent } from "../src/features/daily-talk/said-page.tsx";
import { SpeakerCard, type Speaker } from "../src/features/daily-talk/speaker-card.tsx";
import { TalkBar } from "../src/features/daily-talk/talk-bar.tsx";
import {
  TalkFoot,
  type TurnFoot,
  type TurnFootEvent,
} from "../src/features/daily-talk/talk-foot.tsx";
import {
  GroundText,
  TalkGround,
  TalkScreen,
  ThaiWord,
} from "../src/features/daily-talk/talk-screen.tsx";
import type { TalkVoice } from "../src/features/daily-talk/talk-voice.ts";
import type { LineEnd } from "../src/features/daily-talk/use-line-voice.ts";
import { VoiceDots, type TurnPhase } from "../src/features/daily-talk/voice-dots.tsx";
import { WordPair } from "../src/features/daily-talk/word-pair.tsx";
import { talkLine, views } from "./talk-harness.tsx";

const landlady: Speaker = { picture: "profiles/landlady", name: "Your landlady" };
const cook: Speaker = { picture: "profiles/cook", name: "The cook", role: "at the corner" };
const like = talkLine("like-it-a-lot");

interface FrameProps {
  ground: TalkPlaceName;
  picture: PlacePicture;
  view: PlaceView;
  step?: number;
  isSoundOff?: boolean;
  children: ReactNode;
}

function Frame({ ground, picture, view, step, isSoundOff = false, children }: FrameProps) {
  return (
    <TalkScreen ground={ground}>
      <Place picture={picture} view={view}>
        <TalkBar
          progress={step === undefined ? undefined : { step, of: 12 }}
          isSoundOff={isSoundOff}
          onEvent={ignore}
        />
      </Place>
      {children}
    </TalkScreen>
  );
}

/** `meaning` shows the English of the line, and `whole` the line itself. */
export type LineHelp = "none" | "meaning" | "whole";

export interface AnswerPageProps {
  voice: TalkVoice;
  phase?: TurnPhase;
  help?: LineHelp;
  missed?: number | undefined;
  isHushed?: boolean;
  slowerTaps?: number;
  foot?: Partial<Omit<TurnFoot, "form" | "onEvent">>;
  onEvent?: (event: TurnFootEvent) => void;
  onHeard?: (end: LineEnd) => void;
}

/** The landlady believes something wrong, and the Learner tells her. */
export function AnswerPage({
  voice,
  phase = "ready",
  help = "none",
  missed,
  isHushed = phase === "speaking",
  slowerTaps = 0,
  foot,
  onEvent = ignore,
  onHeard = ignore,
}: AnswerPageProps) {
  const again = talkLine("say-that-again");
  const said = phase === "tooShort" ? again : talkLine("im-good#2");
  const hasCard = missed === undefined && help !== "whole" && phase !== "quietly";
  return (
    <Frame ground="stairs" picture={{ gecko: "asks" }} view={views.wall} step={1}>
      <TalkGround
        screen={`${help} ${missed}`}
        card={
          hasCard && (
            <SpeakerCard
              speaker={landlady}
              line={said.spoken}
              meaning={said === again ? again.meaning : "I hear you don't like mango?"}
              voice={voice}
              isInEnglish
              isFirstOfVisit={said !== again}
              isHushed={isHushed}
              pointsTo={0.82}
            />
          )
        }
      >
        {help === "whole" ? (
          <>
            <NewLine
              line={like.spoken}
              meaning={like.meaning}
              over="You told Golf something else. Tell her:"
              voice={voice}
              comes="stands"
              isHushed={isHushed}
              slowerTaps={slowerTaps}
            />
            <VoiceDots line={like.spoken} phase={phase} voice={voice} />
          </>
        ) : (
          <>
            {help === "none" && missed === undefined ? (
              <GroundText over="She stands at your door." size="question">
                What do you tell her?
              </GroundText>
            ) : (
              <GroundText
                over={
                  missed === undefined ? "You told Golf something else. Tell her:" : missedAgain
                }
                size="line"
              >
                {like.meaning}
              </GroundText>
            )}
            <VoiceDots
              line={like.spoken}
              phase={phase}
              voice={voice}
              missed={missed}
              onHeard={onHeard}
            >
              {help === "none" && missed === undefined && (
                <QuietButton isAnswer onPress={ignore}>
                  Just nod
                </QuietButton>
              )}
            </VoiceDots>
          </>
        )}
      </TalkGround>
      <TalkFoot
        form="turn"
        line={like.spoken}
        speaking="aloud"
        help={help === "whole" ? "slower" : "help"}
        wasTooShort={phase === "tooShort"}
        clock={voice.clock}
        onEvent={onEvent}
        {...foot}
      />
    </Frame>
  );
}

export interface SaidProps {
  voice: TalkVoice;
  onEvent?: (event: SaidPageEvent) => void;
}

export function LikePage({ voice, onEvent = ignore }: SaidProps) {
  return (
    <Frame ground="stairs" picture={{ gecko: "asks" }} view={views.wall} step={2}>
      <SaidPage line={like.spoken} meaning={like.meaning} voice={voice} onEvent={onEvent} />
    </Frame>
  );
}

export interface NewLinePageProps {
  voice: TalkVoice;
  canChange?: boolean;
  phase?: TurnPhase;
  onEvent?: (event: NewLineEvent) => void;
  onFoot?: (event: TurnFootEvent) => void;
}

export function NewLinePage({
  voice,
  canChange = false,
  phase = "ready",
  onEvent = ignore,
  onFoot = ignore,
}: NewLinePageProps) {
  const { spoken, meaning } = talkLine("brought-you-something");
  return (
    <Frame ground="desk" picture={{ street: "ploy/desk" }} view={views.desk} step={9}>
      <TalkGround>
        <NewLine
          line={spoken}
          meaning={meaning}
          over="Ploy is hungry. Say it as your landlady did. Listen first, then tell her:"
          voice={voice}
          comes="grows"
          isHushed={phase === "speaking"}
          rows={twoRows}
          canChange={canChange}
          onEvent={onEvent}
        />
        <VoiceDots line={spoken} phase={phase} voice={voice} />
      </TalkGround>
      <TalkFoot
        form="turn"
        line={spoken}
        speaking="aloud"
        help="slower"
        wasTooShort={false}
        clock={voice.clock}
        onEvent={onFoot}
      />
    </Frame>
  );
}

export interface PlatePageProps {
  voice: TalkVoice;
  state: "asks" | "nodded" | "told";
  onHeard?: () => void;
}

/** The cook brings a plate that is nearly right. */
export function PlatePage({ voice, state, onHeard = ignore }: PlatePageProps) {
  const [shrimp, chicken] = [talkLine("order-khao-pad-shrimp"), talkLine("order-khao-pad-chicken")];
  return (
    <Frame ground="stall" picture={{ street: "stall/stall" }} view={views.stall} step={11}>
      {state === "asks" ? (
        <TalkGround
          card={
            <SpeakerCard
              speaker={cook}
              line={shrimp.spoken}
              meaning={shrimp.meaning}
              voice={voice}
              isInEnglish={false}
              isFirstOfVisit={false}
              isHushed={false}
              pointsTo={0.4}
            />
          }
        >
          <GroundText
            over="In the evening you order the same again at the stall. She puts a plate in front of you. Is it yours?"
            size="question"
          >
            What do you tell her?
          </GroundText>
          <VoiceDots line={chicken.spoken} phase="ready" voice={voice}>
            <QuietButton isAnswer onPress={ignore}>
              Just nod
            </QuietButton>
          </VoiceDots>
        </TalkGround>
      ) : (
        <TalkGround screen={state}>
          <WordPair
            theirs={{ label: "She brought", line: shrimp.spoken }}
            own={{ label: "You ordered", line: chicken.spoken }}
            voice={voice}
            onHeard={onHeard}
          />
          <GroundText size="question">
            {state === "nodded"
              ? "So tonight you eat shrimp."
              : "It was the wrong plate. She laughs, and takes it back."}
          </GroundText>
        </TalkGround>
      )}
      {state === "asks" ? (
        <TalkFoot
          form="turn"
          line={chicken.spoken}
          speaking="aloud"
          help="help"
          wasTooShort={false}
          hasHint
          clock={voice.clock}
          onEvent={ignore}
        />
      ) : (
        <TalkFoot
          form="step"
          go={state === "nodded" ? "Tell her after all" : "Eat and go home"}
          other={state === "nodded" ? "Shrimp is fine" : undefined}
          onEvent={ignore}
        />
      )}
    </Frame>
  );
}

export interface HelloPageProps {
  voice: TalkVoice;
  phase?: TurnPhase;
  onEvent?: (event: TurnFootEvent) => void;
}

/** The first word to Ploy. */
export function HelloPage({ voice, phase = "ready", onEvent = ignore }: HelloPageProps) {
  const { spoken, meaning } = talkLine("hello");
  return (
    <Frame ground="desk" picture={{ street: "ploy/desk" }} view={views.deskWide}>
      <TalkGround>
        <GroundText over="Ploy is back. Say to her:" size="line">
          {meaning}
        </GroundText>
        <VoiceDots line={spoken} phase={phase} voice={voice}>
          <p className="text-ui-lead text-muted-foreground">Help is one tap away.</p>
        </VoiceDots>
      </TalkGround>
      <TalkFoot
        form="turn"
        line={spoken}
        speaking="aloud"
        help="help"
        wasTooShort={phase === "tooShort"}
        hasHint
        clock={voice.clock}
        onEvent={onEvent}
      />
    </Frame>
  );
}

const missedAgain = (
  <>
    Once more, with{" "}
    {lineWords(like.spoken)
      .slice(1, 2)
      .map((word) => (
        <ThaiWord key={word.from} word={word} />
      ))}
    . Tell her:
  </>
);
const twoRows = [
  [0, 1, 2],
  [3, 4],
] as const;

export function ignore(): void {}
