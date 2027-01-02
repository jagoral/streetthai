import { mostLettersOfOwnWord, type ChoiceOption } from "@streetthai/talk";
import { useEffect, useRef, useState } from "react";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { QuietButton } from "../daily-talk/quiet-button.tsx";
import { TalkGround } from "../daily-talk/talk-screen.tsx";
import { DishPicture } from "../food/dish-picture.tsx";
import { findDishes } from "../words/dish-search.ts";
import { WordField } from "../words/word-field.tsx";
import { wordsOfOption } from "./choice-body.tsx";
import { lineOf, useTalkNow } from "./talk-now.ts";
import { useClipOnTap } from "./use-clip-on-tap.ts";

export interface DaySearchProps {
  pictures: readonly ChoiceOption[];
  isDishes: boolean;
  onChoose: (option: ChoiceOption) => void;
  onOwnWord: (words: string) => void;
  onDontSay: () => void;
}

/** Every answer that has a recording, found in English or by its name. The Learner's own word always stands last. */
export function DaySearch({ pictures, isDishes, onChoose, onOwnWord, onDontSay }: DaySearchProps) {
  const { talk } = useTalkNow();
  const [text, setText] = useState("");
  const place = useRef<HTMLDivElement>(null);
  const own = text.trim().slice(0, mostLettersOfOwnWord);
  const names = new Map(talk.texts.dishes.map(({ slug, name }) => [slug, name]));
  const found = isDishes ? dishesFound() : pictures.filter((one) => fits(wordsOfOption(one, talk)));

  useEffect(() => {
    place.current?.querySelector("input")?.focus();
  }, []);

  function dishesFound(): readonly ChoiceOption[] {
    if (own === "") return pictures;
    const slugs = findDishes(talk.texts.dishes, own).map(({ slug }) => slug);
    const byName = pictures.filter(({ id }) => slugs.includes(id));
    return byName.toSorted((one, other) => slugs.indexOf(one.id) - slugs.indexOf(other.id));
  }

  function fits(words: string): boolean {
    return words.toLowerCase().includes(own.toLowerCase());
  }

  return (
    <TalkGround screen="search">
      <h1 className="sr-only">Something else</h1>
      <div ref={place}>
        <WordField
          text={text}
          onChange={setText}
          onEnter={() => {
            const [first] = found;
            if (first !== undefined && own !== "") onChoose(first);
            else if (own !== "") onOwnWord(own);
          }}
          name={isDishes ? "Find a dish" : "Find what you did"}
        />
      </div>
      <ul aria-label="Answers" className="flex flex-col gap-2">
        {found.map((option) => (
          <li key={option.id}>
            <AnswerRow
              option={option}
              name={isDishes ? (names.get(option.id) ?? option.id) : wordsOfOption(option, talk)}
              isDish={isDishes}
              onPress={() => onChoose(option)}
            />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2 pb-4">
        {own !== "" && (
          <QuietButton
            isAnswer
            onPress={() => onOwnWord(own)}
          >{`Say my own word: ${own}`}</QuietButton>
        )}
        <QuietButton onPress={onDontSay}>I'd rather not say</QuietButton>
      </div>
    </TalkGround>
  );
}

interface AnswerRowProps {
  option: ChoiceOption;
  name: string;
  isDish: boolean;
  onPress: () => void;
}

function AnswerRow({ option, name, isDish, onPress }: AnswerRowProps) {
  return (
    <div className="flex min-h-16 items-center gap-2 rounded-[22px] bg-card pr-2 text-card-foreground">
      <button
        type="button"
        onClick={onPress}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-[22px] py-1 pl-3 text-left text-ui-lead touch-control"
      >
        {isDish && <DishPicture slug={option.id} className="size-13 max-[374px]:size-11" />}
        <span className="min-w-0 flex-1">{name}</span>
      </button>
      {option.line !== undefined && <HearRow line={option.line} />}
    </div>
  );
}

interface HearRowProps {
  line: string;
}

function HearRow({ line: id }: HearRowProps) {
  const { talk, voice } = useTalkNow();
  const { line } = lineOf(talk, { line: id, voice: talk.voice });
  const { isPlaying, toggle } = useClipOnTap(voice, line);
  return voice.isOff ? null : <LinePlay isPlaying={isPlaying} onPress={toggle} surface="card" />;
}
