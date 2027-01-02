import { startingLarge } from "../daily-talk/talk-text.ts";
import type { ChoiceOption, MomentOf } from "@streetthai/talk";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { QuietButton } from "../daily-talk/quiet-button.tsx";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { hasCard, HeardCard } from "./heard-card.tsx";
import { lineOf, useTalkNow } from "./talk-now.ts";
import type { Talk } from "./use-talk.ts";
import { sentencesOf } from "./turn-words.ts";
import { useClipOnTap } from "./use-clip-on-tap.ts";

export interface ChoiceBodyProps {
  moment: MomentOf<"choice">;
}

/** "What do you do?" Two things to do stand under the hand, and more of them in a list. */
export function ChoiceBody({ moment }: ChoiceBodyProps) {
  const { talk, send } = useTalkNow();
  const { told, options, asks, at } = moment;
  const over = sentencesOf(told).join(" ");
  const [first, second, ...more] = options;
  const isPair =
    first !== undefined &&
    second !== undefined &&
    more.length === 0 &&
    options.every(({ hear }) => hear === undefined);
  return (
    <>
      <TalkGround card={hasCard(told) && <HeardCard at={at} told={told} />}>
        <GroundText over={over === "" ? undefined : over} size="question">
          {asks}
        </GroundText>
        {!isPair && <AnswerList options={options} onChoose={({ press }) => send(press)} />}
      </TalkGround>
      {isPair && (
        <TalkFoot
          form="choice"
          answers={[wordsOfOption(first, talk), wordsOfOption(second, talk)]}
          onEvent={({ which }) => send((which === 0 ? first : second).press)}
        />
      )}
    </>
  );
}

export interface AnswerListProps {
  options: readonly ChoiceOption[];
  onChoose: (option: ChoiceOption) => void;
}

/** Answers that are equally good, one under the other. 1 to 9 choose them on a keyboard. */
export function AnswerList({ options, onChoose }: AnswerListProps) {
  const { talk } = useTalkNow();
  useStageKeys(
    Object.fromEntries(
      options.slice(0, 9).map((option, place) => [`${place + 1}`, () => onChoose(option)]),
    ),
  );
  return (
    <ul className="-mx-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2 pb-3">
      {options.map((option) => (
        <li key={option.id} className="flex items-center gap-2">
          <QuietButton isAnswer onPress={() => onChoose(option)} className="min-h-13 flex-1">
            {wordsOfOption(option, talk)}
          </QuietButton>
          {option.hear !== undefined && <HearAnswer clip={option.hear} />}
        </li>
      ))}
    </ul>
  );
}

export interface HearAnswerProps {
  clip: NonNullable<ChoiceOption["hear"]>;
  describedBy?: string;
}

/** Play beside an answer. It is not there while the sound is off. */
export function HearAnswer({ clip, describedBy }: HearAnswerProps) {
  const { talk, voice } = useTalkNow();
  const { line } = lineOf(talk, clip);
  const { isPlaying, toggle } = useClipOnTap(voice, line);
  return voice.isOff ? null : (
    <LinePlay isPlaying={isPlaying} onPress={toggle} surface="ground" describedBy={describedBy} />
  );
}

/** What an answer is called. A line of the Learner has its English. */
export function wordsOfOption({ words, line, id }: ChoiceOption, talk: Talk): string {
  const meaning = line === undefined ? undefined : talk.lines.find(line, talk.voice)?.meaning;
  const label = words ?? meaning ?? id;
  return startingLarge(label);
}
