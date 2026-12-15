import type { PhraseCard, Syllable } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { AppShell, BodyText } from "./app-shell.tsx";
import { ListRowContent, listRowClassName } from "./list-row.tsx";

export interface PhraseListProps {
  phrases: readonly PhraseCard[];
}

/**
 * The Phrases tab: one soft row per loaded Phrase Card with its meaning and a quiet Sound
 * Spelling line, each opening the card. No Thai script on the list (ch.07 §1C).
 */
export function PhraseList({ phrases }: PhraseListProps) {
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
                  detail={soundSpelling(card.lines.male.syllables)}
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
