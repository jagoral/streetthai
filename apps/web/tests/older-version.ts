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
  return {
    ...storage,
    getItem: (key) => (isOfTalks(key) ? null : storage.getItem(key)),
    setItem: (key, value) => {
      if (!isOfTalks(key)) storage.setItem(key, value);
    },
  };
}

function isOfTalks(key: string): boolean {
  return key === lineChecksKey || key === talksDoneKey;
}
