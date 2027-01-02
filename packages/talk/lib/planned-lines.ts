import type { NamedLine } from "./script-lines.ts";
import type { Planned, PlannedOption } from "./visit.ts";

/** Every line that these turns can play, on each of their ways. */
export function namedIn(turns: readonly Planned[]): readonly NamedLine[] {
  return turns.flatMap((turn): readonly NamedLine[] => {
    switch (turn.is) {
      case "voice":
        return [{ line: turn.line, by: turn.who.id }];
      case "line":
        return [{ line: turn.use.line, by: "learner" }];
      case "exchange":
        return namedIn(turn.turns);
      case "choice":
        return turn.options.flatMap(namedInOption);
      case "day":
        return [
          ...[...turn.pictures, ...turn.sentences].flatMap(namedInOption),
          ...namedIn([...turn.after, ...(turn.notThisTime ?? [])]),
        ];
      case "ways":
        return Object.values(turn.ways).flatMap(namedIn);
      default:
        return [];
    }
  });
}

function namedInOption({ line, kinds, after }: PlannedOption): readonly NamedLine[] {
  return [
    ...(line === null ? [] : [{ line, by: "learner" } as const]),
    ...kinds.flatMap(namedInOption),
    ...namedIn(after),
  ];
}
