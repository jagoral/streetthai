import type { PhraseCard, Syllable, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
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
              <Link
                to="/phrases/$id"
                params={{ id: card.id }}
                className="flex min-h-11 items-center gap-3 rounded-3xl bg-card py-3.5 pr-3 pl-4 wrap-anywhere text-card-foreground"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-ui-md font-medium">{card.meaning}</span>
                  <span aria-hidden="true" className="font-sound text-ui-sm text-muted-foreground">
                    {soundSpelling(card.lines[voice].syllables)}
                  </span>
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4.5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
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
