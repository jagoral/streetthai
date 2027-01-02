import type { Voice } from "@streetthai/content";
import { shortDate } from "../days/day-words.ts";
import type { DiaryEntry } from "../days/diary-entry.ts";
import { PlacePage, placeTitleClassName, WayBack } from "../three-places/place-parts.tsx";
import { toDays } from "./days-words.ts";
import { useDaysVoice, useDiary } from "./my-days.ts";
import { SpokenRow } from "./spoken-row.tsx";
import { useDayLines } from "./use-day-lines.ts";
import { usePlaysInTurn } from "./use-plays-in-turn.ts";

/** The real people that the Learner heard, on a phone. */
export function PeopleOnPhone() {
  const people = usePeople();
  return (
    <PlacePage>
      <WayBack to={toDays} />
      {people !== undefined && (
        <>
          <h1 tabIndex={-1} className={placeTitleClassName}>
            {peopleTitle(people.length)}
          </h1>
          <PeopleHeard people={people} />
        </>
      )}
    </PlacePage>
  );
}

export type DiaryPerson = Extract<DiaryEntry, { kind: "real" }>;

/** They come from the diary, the newest first, or `undefined` until the browser has taken the page over. */
export function usePeople(): readonly DiaryPerson[] | undefined {
  return useDiary()?.entries.flatMap((entry) => (entry.kind === "real" ? entry : []));
}

/** "Six real people you heard" */
export function peopleTitle(count: number): string {
  if (count === 0) return "Nobody yet";
  return `${numbers[count - 1] ?? count} real ${count === 1 ? "person" : "people"} you heard`;
}

export interface PeopleHeardProps {
  people: readonly DiaryPerson[];
}

/** What they said, in the voice that is not the Learner's. */
export function PeopleHeard({ people }: PeopleHeardProps) {
  const voice = useDaysVoice();
  const lines = useDayLines(people.map(({ line }) => line));
  const plays = usePlaysInTurn(people.length);
  const theirVoice: Voice = lines.voice === "female" ? "male" : "female";
  const to = people.every((person) => person.to === people[0]?.to) ? people[0]?.to : undefined;
  return (
    <>
      <p className="pt-1 pb-3 text-ui-lead text-balance text-muted-foreground">
        {people.length === 0
          ? "When you tell somebody in a talk what you heard out there, it comes here."
          : `You told ${to ?? "the street"} what they said. An AI voice says it again.`}
      </p>
      <ul>
        {people.map((person, place) => {
          const line = lines.lineOf(person.line, theirVoice)?.spoken;
          const english = `“${person.caught === "word" ? `… ${person.english} …` : person.english}”`;
          return (
            <li key={person.id} id={person.day} className="scroll-mt-4">
              {line === undefined ? (
                <div className="border-t border-border py-3.5">
                  <p className="text-ui-sm text-muted-foreground">{whoSaid(person)}</p>
                  <p className="text-ui-lead font-medium">{english}</p>
                </div>
              ) : (
                <SpokenRow
                  over={whoSaid(person)}
                  english={english}
                  line={line}
                  voice={voice}
                  side="list"
                  plays={plays}
                  place={place}
                />
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function whoSaid({ who, english, caught, day }: DiaryPerson): string {
  const date = shortDate(day);
  if (caught === "word") return `${who} said a lot, and you caught one word, ${date}`;
  return `${who} ${english.endsWith("?") ? "asked" : "said"}, ${date}`;
}

const numbers = [
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
];
