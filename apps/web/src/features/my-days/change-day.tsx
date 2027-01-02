import type { DishSummary, TalkLine } from "@streetthai/content";
import { mostLettersOfOwnWord } from "@streetthai/talk";
import { useNavigate, useRouteContext } from "@tanstack/react-router";
import { useEffect, useId, useState } from "react";
import { useWayBack } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { answerClassName, mainAnswerClassName, QuestionSheet } from "../account/question-sheet.tsx";
import { dayPictures, dayPictureWords } from "../days/day-picture-words.ts";
import { dateAndMonth } from "../days/day-words.ts";
import type { DiaryDay } from "../days/diary-entry.ts";
import type { OtherAnswer } from "../days/diary.ts";
import { asSentence, isMeal, otherDish, ownAnswer } from "../days/other-answer.ts";
import { DayPicture } from "./day-picture.tsx";
import { toDays } from "./days-words.ts";
import { useMyDays } from "./my-days.ts";
import { useDayLines } from "./use-day-lines.ts";

export interface ChangeDayProps {
  day: DiaryDay;
  isOpen: boolean;
  onClose: () => void;
}

/** What somebody can do with a day that is not as they meant it: another picture, a word of their own, or take it out. */
export function ChangeDay({ day, isOpen, onClose }: ChangeDayProps) {
  const [step, setStep] = useState<Step>({ is: "menu" });
  const { diary, news } = useMyDays();
  const navigate = useNavigate();
  const { link } = useWayBack(toDays);

  function close() {
    onClose();
    setStep({ is: "menu" });
  }

  function change(answer: OtherAnswer) {
    close();
    diary.changeAnswer(day.id, answer);
  }

  async function takeOut() {
    close();
    await navigate(link);
    const undo = diary.takeOut(day.id);
    news.tell({ words: `${dateAndMonth(day.day)} is taken out`, undo });
  }

  return (
    <QuestionSheet
      open={isOpen}
      onClose={close}
      title={titles[step.is]}
      text={step.is === "own" ? ownWordText : `${dateAndMonth(day.day)}: ${day.english}`}
    >
      {step.is === "menu" && (
        <>
          <ul className="-mt-3">
            <Choice
              title="Choose another answer"
              detail="Maybe you tapped the wrong picture."
              onPress={() => setStep({ is: "pictures" })}
            />
            <Choice
              title="Say something else for this day"
              detail="With your own word"
              onPress={() => setStep({ is: "own" })}
            />
            <Choice
              title="Take this day out"
              detail="Your lines stay. You can undo it at once."
              onPress={() => void takeOut()}
            />
          </ul>
          <button type="button" onClick={close} className={answerClassName}>
            Keep it as it is
          </button>
        </>
      )}
      {step.is === "pictures" && (
        <Pictures
          isOfMeals={isMeal(day.picture)}
          onChoose={(shown, lines) => {
            const [only, ...others] = lines;
            if (only !== undefined && others.length === 0) change(answerOf(shown, only));
            else setStep({ is: "answers", shown, lines });
          }}
        />
      )}
      {step.is === "answers" && (
        <ul className="flex flex-col gap-2">
          {step.lines.map((line) => (
            <li key={line.id}>
              <button
                type="button"
                onClick={() => change(answerOf(step.shown, line))}
                className={cn(answerClassName, "justify-start text-left")}
              >
                {asSentence(line.meaning)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {step.is === "own" && <OwnWordField day={day} onGive={change} />}
    </QuestionSheet>
  );
}

type Step =
  | { readonly is: "menu" | "pictures" | "own" }
  | { readonly is: "answers"; readonly shown: ShownAnswer; readonly lines: readonly TalkLine[] };

type ShownAnswer = Pick<OtherAnswer, "picture" | "word">;

const titles = {
  menu: "Change this day",
  pictures: "Choose another answer",
  answers: "What do you say?",
  own: "Your own word",
} as const satisfies Readonly<Record<Step["is"], string>>;

const ownWordText = "It stays on this phone, as all your days do. No voice says it.";

function answerOf(shown: ShownAnswer, { id, meaning }: TalkLine): OtherAnswer {
  return { ...shown, english: asSentence(meaning), line: id };
}

interface ChoiceProps {
  title: string;
  detail: string;
  onPress: () => void;
}

function Choice({ title, detail, onPress }: ChoiceProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onPress}
        className="flex min-h-17 w-full flex-col justify-center py-2 text-left touch-control transition-opacity duration-120 ease-settle hover:opacity-80 active:opacity-60"
      >
        <span className="text-ui-lead font-medium">{title}</span>
        <span className="text-ui-note text-muted-foreground">{detail}</span>
      </button>
    </li>
  );
}

interface PicturesProps {
  isOfMeals: boolean;
  onChoose: (shown: ShownAnswer, lines: readonly TalkLine[]) => void;
}

/** Every picture that a recorded line goes with: dishes for a meal, and days for the rest. */
function Pictures({ isOfMeals, onChoose }: PicturesProps) {
  const { answers, lineOf, voice } = useDayLines(hungry);
  const dishes = useDishes(isOfMeals);
  if (answers === undefined) return <p className="min-h-60" />;
  const choices = isOfMeals
    ? [
        { shown: notYet, lines: hungry.flatMap((id) => lineOf(id) ?? []) },
        ...dishes.map((dish) => ({
          shown: otherDish(dish),
          lines: answers.dishAnswers(dish.slug, voice),
        })),
      ]
    : dayPictures.map((picture) => ({
        shown: { picture: `days/${picture}`, word: dayPictureWords[picture] },
        lines: answers.dayAnswers(picture, voice),
      }));
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-x-2.5 gap-y-3.5">
      {choices
        .filter(({ lines }) => lines.length > 0)
        .map(({ shown, lines }) => (
          <li key={shown.picture}>
            <button
              type="button"
              onClick={() => onChoose(shown, lines)}
              className="w-full touch-control rounded-2xl text-center transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
            >
              <DayPicture name={shown.picture} className="h-18 w-full rounded-2xl" />
              <span className="block pt-1.25 text-ui-sm wrap-anywhere">{shown.word}</span>
            </button>
          </li>
        ))}
    </ul>
  );
}

interface OwnWordFieldProps {
  day: DiaryDay;
  onGive: (answer: OtherAnswer) => void;
}

function OwnWordField({ day, onGive }: OwnWordFieldProps) {
  const id = useId();
  const [text, setText] = useState(day.ownWord ?? "");
  const answer = ownAnswer(text, day.picture);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (answer !== undefined) onGive(answer);
      }}
    >
      <label htmlFor={id} className="text-ui-note text-muted-foreground">
        In English, or as you say it
      </label>
      <input
        id={id}
        type="text"
        value={text}
        maxLength={mostLettersOfOwnWord}
        autoComplete="off"
        enterKeyHint="done"
        onChange={({ target }) => setText(target.value)}
        className="min-h-13 w-full rounded-2xl bg-card px-4 text-ui-lead text-card-foreground shadow-[inset_0_0_0_1px_var(--input)] outline-hidden focus:shadow-[inset_0_0_0_2px_var(--foreground)] forced-colors:border"
      />
      <button
        type="submit"
        aria-disabled={answer === undefined}
        className={cn(mainAnswerClassName, "aria-disabled:opacity-60")}
      >
        Use it
      </button>
    </form>
  );
}

/** What somebody says who has not eaten yet. */
const hungry = ["not-yet-hungry", "core-havent-eaten-yet"] as const;
const notYet: ShownAnswer = { picture: "food/did-not-eat", word: "nothing yet" };

function useDishes(isWanted: boolean): readonly DishSummary[] {
  const { content } = useRouteContext({ from: "__root__" });
  const [dishes, setDishes] = useState<readonly DishSummary[]>(none);
  useEffect(() => {
    if (!isWanted) return;
    let isCurrent = true;
    content.loadLists().then(
      (lists) => isCurrent && setDishes(lists.dishes),
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [content, isWanted]);
  return dishes;
}

const none: readonly DishSummary[] = [];
