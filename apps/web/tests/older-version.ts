import { parseHeldProgress, type AccountProgress } from "@streetthai/progress";
import { lineChecksKey } from "../src/features/daily-talk/kept-lines.ts";
import { talksDoneKey } from "../src/features/daily-talk/talks-done.ts";
import type { NoteStorage } from "../src/features/saved/saved-notes.ts";

const kindThatNoVersionKnows = "unread";

export const asOlderReads = (text: string) =>
  text
    .replaceAll('"kind":"checks"', `"kind":"${kindThatNoVersionKnows}"`)
    .replaceAll('"checks:', `"${kindThatNoVersionKnows}:`);

export const asNewerReads = (text: string) =>
  text
    .replaceAll(`"kind":"${kindThatNoVersionKnows}"`, '"kind":"checks"')
    .replaceAll(`"${kindThatNoVersionKnows}:`, '"checks:');

export function heldAs(
  { version, entries, others }: AccountProgress,
  read: (text: string) => string,
): AccountProgress {
  const text = JSON.stringify([...entries.values(), ...others.values()]);
  return { version, ...parseHeldProgress(read(text)) };
}

export function withoutTalks(storage: NoteStorage): NoteStorage {
  const isUnknown = (key: string) => key === lineChecksKey || key === talksDoneKey;
  return {
    ...storage,
    getItem: (key) => (isUnknown(key) ? null : storage.getItem(key)),
    setItem: (key, value) => {
      if (!isUnknown(key)) storage.setItem(key, value);
    },
  };
}
