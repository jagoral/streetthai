import type { PhraseCard, Syllable, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
import { ListRowContent, listRowClassName } from "../../components/list-row.tsx";
import { DEFAULT_LEARNER_VOICE } from "../learner/use-learner-voice.ts";

export interface PhraseListProps {
  phrases: readonly PhraseCard[];
  voice?: Voice;
}

/**
 * The Phrases tab: one soft row per loaded Phrase Card with its meaning and a quiet Sound
 * Spelling line in the learner's voice, each opening the card. No Thai script on the list
 * (ch.07 §1C).
 */
export function PhraseList({ phrases, voice = DEFAULT_LEARNER_VOICE }: PhraseListProps) {
  return (
    <AppShell title="Phrases">
      {phrases.length === 0 ? (
        <BodyText>No phrases yet.</BodyText>
      ) : (
        <ul className="flex flex-col gap-2">
          {phrases.map((card) => (
            <li key={card.id}>
              <Link to="/phrases/$id" params={{ id: card.id }} className={listRowClassName}>
                <ListRowContent
                  title={card.meaning}
                  detail={soundSpelling(card.lines[voice].syllables)}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}

function soundSpelling(syllables: readonly Syllable[]): string {
  return syllables
    .map((syllable) => `${syllable.soundSpelling}${syllable.joinsNext ? "-" : " "}`)
    .join("")
    .trimEnd();
}
