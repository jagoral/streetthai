import { linesToRecord } from "./data/lines-to-record.ts";
import { talkLineMeanings } from "./data/talk-lines.ts";
import { spokenLinesOf } from "./pack-lines.ts";
import type { StoredTalkLines } from "./talk-lines.ts";
import type { StudioPack } from "./schema.ts";

/**
 * Takes the lines of `talkLineMeanings` out of `packs`, and those of `linesToRecord` that a pack holds by now. They
 * have a file of their own, `src/content/talk-lines.json`, because one talk mixes lines of many packs. It grows with
 * the talks and not with the library. It also names the ids that no pack holds yet, and the lines of the packs
 * without a Topic or a Word Set, which neither the index nor the lists name, so that nobody loads a pack to look.
 */
export function talkLinesOf(packs: readonly StudioPack[]): StoredTalkLines {
  const published = new Map(packs.flatMap(spokenLinesOf).map((line) => [line.id, line]));
  const ids = Object.keys({ ...talkLineMeanings, ...linesToRecord });
  const unlisted = packs.filter(
    ({ topic, wordSet }) => topic === undefined && wordSet === undefined,
  );
  return {
    lines: ids.flatMap((id) => published.get(id) ?? []),
    notPublished: ids.filter((id) => !published.has(id)),
    otherIdsByPack: Object.fromEntries(
      unlisted.map((pack) => [
        pack.id,
        spokenLinesOf(pack)
          .map(({ id }) => id)
          .filter((id) => !ids.includes(id)),
      ]),
    ),
  };
}
