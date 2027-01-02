import type { ChoiceOption, MomentOf } from "@streetthai/talk";
import { useEffect, useMemo, useState } from "react";
import { cn } from "../../lib/utils.ts";
import { QuietButton } from "../daily-talk/quiet-button.tsx";
import { answerEdge } from "../daily-talk/talk-classes.ts";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { dayPictureWords } from "../days/day-picture-words.ts";
import { StreetPicture, type StreetPictureName } from "../street-pictures/street-picture.tsx";
import { streetPictureFiles } from "../street-pictures/pictures/files.ts";
import { AnswerList, wordsOfOption } from "./choice-body.tsx";
import { DaySearch } from "./day-search.tsx";
import { hasCard, HeardCard } from "./heard-card.tsx";
import { useTalkNow } from "./talk-now.ts";
import { sentencesOf } from "./turn-words.ts";
import { usuallyTold } from "./usually-told.ts";

export interface DayBodyProps {
  moment: MomentOf<"your-day">;
}

/** A question about the Learner's real day. Each answer is as good as the next, and nobody has to give one. */
export function DayBody({ moment }: DayBodyProps) {
  const { talk, send, focusWords } = useTalkNow();
  const [view, setView] = useState<"question" | "search">("question");
  const [withWhat, setWithWhat] = useState<ChoiceOption>();
  const { at, told, pictures, sentences, own, dontSay, quiet, notThisTime } = moment;
  const shown = useMemo(() => usuallyTold(pictures, talk.toldBefore), [pictures, talk.toldBefore]);
  const isDishes = pictures.some(({ id }) => !(id in dayPictureWords));
  const over = sentencesOf(told).join(" ");

  useEffect(() => {
    if (withWhat !== undefined) focusWords();
  }, [focusWords, withWhat]);

  function choose(option: ChoiceOption) {
    if (option.kinds === undefined) send(option.press);
    else {
      setView("question");
      setWithWhat(option);
    }
  }

  if (view === "search" && own !== undefined) {
    return (
      <DaySearch
        pictures={pictures}
        isDishes={isDishes}
        onChoose={choose}
        onOwnWord={(words) => send({ ...own, words })}
        onDontSay={() => send(dontSay)}
      />
    );
  }

  const card = hasCard(told) && (
    <HeardCard at={at} told={told} isSilentAtFirst={withWhat !== undefined} />
  );

  if (withWhat?.kinds !== undefined) {
    return (
      <TalkGround card={card} screen="with what">
        <GroundText over={`${wordsOfOption(withWhat, talk)}.`} size="question">
          With what?
        </GroundText>
        <AnswerList options={withWhat.kinds} onChoose={({ press }) => send(press)} />
      </TalkGround>
    );
  }

  const [first, second, ...more] = sentences;
  const isPair =
    pictures.length === 0 && first !== undefined && second !== undefined && more.length === 0;
  const asks =
    pictures.length > 0 ? (isDishes ? "What was it?" : "What did you do?") : "What is true?";
  return (
    <>
      <TalkGround card={card} screen="question">
        <GroundText over={over === "" ? undefined : over} size="question">
          {asks}
        </GroundText>
        {pictures.length > 0 ? (
          <ul className="-mx-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-2 lg:grid-cols-2">
            {shown.map((option) => (
              <li key={option.id}>
                <PictureAnswer option={option} isDish={isDishes} onPress={() => choose(option)} />
              </li>
            ))}
            {sentences.map((option) => (
              <li key={option.id}>
                <PictureAnswer option={option} isDish onPress={() => send(option.press)} />
              </li>
            ))}
          </ul>
        ) : (
          !isPair && <AnswerList options={sentences} onChoose={({ press }) => send(press)} />
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          {own !== undefined && (
            <QuietButton isAnswer onPress={() => setView("search")}>
              Something else
            </QuietButton>
          )}
          {notThisTime !== undefined && (
            <QuietButton onPress={() => send(notThisTime)}>I didn't ask</QuietButton>
          )}
          {own === undefined && (
            <QuietButton onPress={() => send(dontSay)}>{quiet ?? "I'd rather not say"}</QuietButton>
          )}
        </div>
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

interface PictureAnswerProps {
  option: ChoiceOption;
  isDish: boolean;
  onPress: () => void;
}

function PictureAnswer({ option, isDish, onPress }: PictureAnswerProps) {
  const { talk } = useTalkNow();
  const picture = pictureOf(option.id, isDish);
  const words = option.id === "nothing" ? "I didn't eat" : wordsOfOption(option, talk);
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        answerEdge,
        "flex min-h-19 w-full items-center gap-2.5 rounded-[22px] bg-card p-1.5 text-left text-ui-lead text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
      )}
    >
      {picture !== undefined && <AnswerPicture name={picture} />}
      <span className={cn("min-w-0 flex-1", picture === undefined && "px-3")}>{words}</span>
    </button>
  );
}

interface AnswerPictureProps {
  name: FoodPicture | DayPictureName;
}

function AnswerPicture({ name }: AnswerPictureProps) {
  return isFood(name) ? (
    <StreetPicture name={name} format="food-72" className="shrink-0 max-[374px]:w-13" />
  ) : (
    <StreetPicture name={name} format="small-72" className="shrink-0 max-[374px]:w-13" />
  );
}

type FoodPicture = Extract<StreetPictureName, `food/${string}`>;
type DayPictureName = Extract<StreetPictureName, `days/${string}`>;

function isFood(name: FoodPicture | DayPictureName): name is FoodPicture {
  return name.startsWith("food/");
}

function pictureOf(id: string, isDish: boolean): FoodPicture | DayPictureName | undefined {
  if (isDish) return foodPictures[id];
  return id in dayPictureWords ? dayPictureOf(id) : undefined;
}

function dayPictureOf(id: string): DayPictureName | undefined {
  const name = `days/${id}`;
  return isDayPicture(name) ? name : undefined;
}

function isDayPicture(name: string): name is DayPictureName {
  return name.startsWith("days/") && name in streetPictureFiles;
}

const foodPictures: Readonly<Record<string, FoodPicture>> = {
  nothing: "food/did-not-eat",
  "boat-noodles": "food/noodles",
  "khao-pad": "food/fried-rice",
  "pad-thai": "food/pad-thai",
};
