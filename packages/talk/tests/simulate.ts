import { argv, stdout } from "node:process";
import type { Minutes } from "../index.ts";
import { street } from "../street.ts";
import type { EveningScript, Scripts } from "../write.ts";
import { walkCourse, type Course, type DayOfCourse } from "./learners.ts";
import { isForEverybody, publishedLibrary, remembering, withCoreLines } from "./real-library.ts";

const lastEvening = 65;

const toTheEnd: Scripts = {
  ...street,
  evenings: [
    ...street.evenings,
    ...Array.from({ length: lastEvening - street.evenings.length }, (_, index): EveningScript => {
      const evening = street.evenings.length + 1 + index;
      const question = "What does the whole street know tomorrow?";
      return {
        evening,
        place: "stall",
        answer: [
          "Somebody has told it on, and it got bigger on the way.",
          "You hear it at the corner.",
        ],
        opens:
          evening === lastEvening
            ? "nothing"
            : { turns: ["An engine goes off."], question, recap: question },
      };
    }),
  ],
};

const everyDay = () => true;
const everybody = publishedLibrary(isForEverybody);

const courses: Readonly<Record<string, () => Omit<Course, "days" | "scripts">>> = {
  "1 min, every day": () => ofLength(1),
  "3 min, every day": () => ofLength(3),
  "6 min, every day": () => ofLength(6),
  "3 min, five days a week": () => ({ ...ofLength(3), comesOn: (day) => day % 7 < 5 }),
  "3 min, half of the time silent": () => ({ ...ofLength(3), silence: 0.5 }),
  "3 min, never asked to speak": () => ({ ...ofLength(3), isSilent: true }),
  "3 min, today's lines": () => ({ ...ofLength(3), library: publishedLibrary() }),
  "3 min, core lines, no Pass": () => ({ ...ofLength(3), library: withCoreLines(everybody) }),
  "3 min, today's lines, no Pass": () => ({ ...ofLength(3), library: everybody }),
};

function ofLength(minutes: Minutes) {
  return { minutes, library: withCoreLines(publishedLibrary()), comesOn: everyDay };
}

const [, , name = "", people = "400"] = argv;
const course = courses[name];

if (course === undefined) {
  stdout.write(`${Object.keys(courses).join("\n")}\n`);
} else {
  const { library, ...rest } = course();
  const fast = remembering(library);
  const walks = Array.from({ length: Number(people) }, (_, seed) =>
    walkCourse({ ...rest, library: fast, scripts: toTheEnd, days: 84 }, seed + 1),
  );
  stdout.write(`${rowOf(name, walks)}\n`);
}

function rowOf(title: string, walks: readonly (readonly DayOfCourse[])[]): string {
  const at = (day: number) => {
    const after = walks.flatMap((walk) => walk[day - 1] ?? []);
    const mean = (of: (one: DayOfCourse) => number) =>
      Math.round(after.reduce((sum, one) => sum + of(one), 0) / after.length);
    return `${mean(({ met }) => met)} / ${mean(({ couldSay }) => couldSay)}`;
  };
  const seconds = (which: (one: DayOfCourse) => boolean) => {
    const all = walks
      .flat()
      .filter(which)
      .flatMap((one) => one.seconds ?? [])
      .toSorted((one, other) => one - other);
    const part = (share: number) => Math.round(all[Math.floor(all.length * share)] ?? 0);
    return `${part(0.5)} (${part(0.1)} to ${part(0.9)})`;
  };
  const talks = walks.flat().filter(({ isBigTalk }) => isBigTalk).length / walks.length;
  const waits = walks.filter((walk) => walk.at(-1)?.hasOneWaiting).length / walks.length;
  return `| ${[
    title,
    at(14),
    at(28),
    at(84),
    seconds(({ day, isBigTalk }) => day > 0 && !isBigTalk),
    seconds(({ day }) => day === 0),
    `${talks.toFixed(1)} of 9, ${seconds(({ isBigTalk }) => isBigTalk)}`,
    `${Math.round(waits * 100)}%`,
  ].join(" | ")} |`;
}
