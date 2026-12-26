import type { PhraseLine, SpokenLine, TopicPhrase, TopicSummary, Voice } from "@streetthai/content";
import type { AudioPlayer } from "../src/audio/audio-player.ts";
import type { ListAccess } from "../src/billing/last-access.ts";
import type { RowCard } from "../src/features/phrases/phrase-row.tsx";
import { TopicScreen } from "../src/features/topics/topic-screen.tsx";
import type { RideMotion } from "../src/ride/ride-motion.ts";
import { usePlaces, type PlaceStore } from "../src/features/topics/places.ts";
import { createFocusReturn, type FocusReturn } from "../src/lib/focus-return.ts";
import { placeStore } from "./home-source.ts";

export const free: ListAccess = { hasPaidAccess: false, passEndedAt: null };
export const paid: ListAccess = { hasPaidAccess: true, passEndedAt: null };

export interface TopicPageProps {
  /** The cards of its one Scene. */
  phrases: readonly TopicPhrase[];
  audio: AudioPlayer;
  voice?: Voice;
  motion?: RideMotion | undefined;
  access?: ListAccess | undefined;
  places?: PlaceStore;
  focusReturn?: FocusReturn;
}

/** The phone page of a free Topic with the given cards. Its best-known line has another name and no clip. */
export function TopicPage({
  phrases,
  voice = "male",
  access = free,
  places = noPlaces,
  focusReturn = noFocus,
  ...screen
}: TopicPageProps) {
  return (
    <TopicScreen
      topic={topicOfCards(phrases)}
      topics={[topicOfCards(phrases)]}
      cardOf={(id) => (id === "best" ? bestCard(phrases) : phrases.find((card) => card.id === id))}
      voice={voice}
      access={access}
      places={usePlaces(places)}
      onStart={places.start}
      focusReturn={focusReturn}
      cards={noCards}
      memory={{ lastOpen: new Map() }}
      {...screen}
    />
  );
}

/** The summary of a free Topic "First days" with the given cards in one Scene. */
export function topicOfCards(phrases: readonly TopicPhrase[]): TopicSummary {
  const lines = phrases[0]?.lines;
  return {
    id: "first-days",
    title: "First days",
    access: "free",
    story: "Nat takes you to Lek's.",
    cultureNotes: [],
    hasPreviewAudio: phrases.some(({ lines: { male } }) => male.clip?.source === "preview"),
    scenes: [
      {
        id: "scene",
        title: "The Scene",
        phrases: phrases.map(({ id, meaning, topicId, access, lines: spoken, replyVariants }) => ({
          id,
          meaning,
          topicId,
          access,
          tones: {
            male: spoken.male.syllables[0]?.tone ?? "mid",
            female: spoken.female.syllables[0]?.tone ?? "mid",
          },
          replies: replyVariants.length,
        })),
        buildUps: [],
      },
    ],
    bestKnown: {
      id: "best",
      meaning,
      strokes: { male: strokesOf(lines?.male), female: strokesOf(lines?.female) },
    },
  };
}

function bestCard([first]: readonly TopicPhrase[]): RowCard | undefined {
  if (first === undefined) return undefined;
  const { male, female } = first.lines;
  return { id: "best", meaning, lines: { male: silent(male), female: silent(female) } };
}

function silent({ clip: _clip, ...line }: PhraseLine): PhraseLine {
  return line;
}

const meaning = "The line to know.";

function strokesOf(line: SpokenLine | undefined) {
  return (line?.syllables ?? []).map(({ tone, joinsNext }) => ({ tone, joinsNext }));
}

const noPlaces = placeStore();
const noCards = { isWaiting: false, retry: () => {} };
const noFocus = createFocusReturn();
