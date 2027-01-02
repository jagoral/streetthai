import type { Moment, Move } from "../index.ts";

/** More moments than any visit has. */
export const mostMoments = 200;

/** Everything that the Learner can do at a moment. */
export function movesOf(moment: Moment): readonly Move[] {
  const spoken = (times: readonly number[]) =>
    "said" in moment ? times.map((ms) => ({ ...moment.said, ms })) : [];
  const changes = "change" in moment && moment.change !== undefined ? [moment.change] : [];
  switch (moment.kind) {
    case "story":
      return [moment.goOn];
    case "grow":
    case "say-after":
      return [moment.cannotTalk, ...spoken([0, 100, 5000]), ...changes];
    case "speak":
      return [
        moment.cannotTalk,
        ...spoken([0, 5000]),
        ...(moment.letPass === undefined ? [] : [moment.letPass]),
        ...(moment.help === undefined ? [] : [moment.help]),
        ...(moment.toChoose ?? []).map(({ press }) => press),
        ...changes,
      ];
    case "line":
      return [
        moment.goOn,
        { ...moment.missed, word: 1 },
        ...(moment.tellAfterAll === undefined ? [] : [moment.tellAfterAll]),
      ];
    case "choice":
      return moment.options.map(({ press }) => press);
    case "your-day":
      return [
        ...[...moment.pictures, ...moment.sentences].flatMap(({ press, kinds = [] }) => [
          press,
          ...kinds.map((kind) => kind.press),
        ]),
        moment.dontSay,
        ...(moment.notThisTime === undefined ? [] : [moment.notThisTime]),
        ...["", " my own soup "].flatMap((words) =>
          moment.own === undefined ? [] : [{ ...moment.own, words }],
        ),
      ];
    case "done":
      return [];
  }
}
