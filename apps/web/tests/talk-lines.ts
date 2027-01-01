import { createContentCatalog, type TalkLine, type Voice } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";

const ids = [
  "like-it-a-lot",
  "brought-you-something",
  "hello",
  "order-khao-pad-shrimp",
  "order-khao-pad-chicken",
  "im-good#2",
  "say-that-again",
  "word-banana",
  "came-for-the-food#2",
  "aircon-technician#2",
] as const;
const { find } = await createContentCatalog("user-testing", committedLibrary).loadTalkLines(ids);

/** A recorded line of the library, in the woman's voice unless another one is named. */
export function talkLine(id: (typeof ids)[number], voice: Voice = "female"): TalkLine {
  const line = find(id, voice);
  if (line === undefined) throw new Error(`nobody recorded ${id}`);
  return line;
}
