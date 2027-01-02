import type { ChoiceOption } from "@streetthai/talk";
import { isDay } from "../days/diary-entry.ts";
import type { DiaryNow } from "../days/diary.ts";

/** How often the Learner has told each picture, by its name in the diary: `dish/pad-thai` or `days/gym`. */
export type ToldBefore = ReadonlyMap<string, number>;

export function toldBeforeIn({ entries }: Pick<DiaryNow, "entries">): ToldBefore {
  const times = new Map<string, number>();
  for (const { picture } of entries.filter(isDay))
    times.set(picture, (times.get(picture) ?? 0) + 1);
  return times;
}

/** The three answers to show first: what the Learner told most often, and then what most people do and eat. */
export function usuallyTold(
  pictures: readonly ChoiceOption[],
  told: ToldBefore,
): readonly ChoiceOption[] {
  const timesOf = ({ id }: ChoiceOption) =>
    (told.get(`dish/${id}`) ?? 0) + (told.get(`days/${id}`) ?? 0);
  const placeOf = ({ id }: ChoiceOption) => {
    const place = atFirst.indexOf(id);
    return place < 0 ? atFirst.length : place;
  };
  return pictures
    .toSorted((one, other) => timesOf(other) - timesOf(one) || placeOf(one) - placeOf(other))
    .slice(0, 3);
}

const atFirst: readonly string[] = [
  "boat-noodles",
  "khao-pad",
  "pad-thai",
  "work-desk",
  "stayed-home",
  "dinner-friends",
];
