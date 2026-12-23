import { createFileRoute } from "@tanstack/react-router";
import { useAccess } from "../../billing/access-store.ts";
import {
  useLearnerVoice,
  useLearnerVoiceChoice,
} from "../../features/learner/use-learner-voice.ts";
import { PhraseList } from "../../features/phrases/phrase-list.tsx";
import { phraseListItems } from "../../features/phrases/phrase-rows.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../../features/phrases/phrase-voices.tsx";
import { PhrasesDesktop } from "../../features/phrases/phrases-desktop.tsx";
import { ByWidth } from "../../stage/by-width.tsx";

export const Route = createFileRoute("/_tabs/phrases")({
  loader: ({ context }) => context.content.listPhrases(),
  component: PhrasesPage,
});

function PhrasesPage() {
  const { db, stage } = Route.useRouteContext();
  return (
    <ByWidth
      phone={<PhrasesOnPhone />}
      desktop={
        <PhraseVoicesProvider learner={useLearnerVoiceChoice(db)} memory={stage}>
          <PhrasesOnDesktop />
        </PhraseVoicesProvider>
      }
    />
  );
}

function PhrasesOnPhone() {
  const phrases = Route.useLoaderData();
  const { access, audio, db, focusReturn } = Route.useRouteContext();
  const voice = useLearnerVoice(db);
  return (
    <PhraseList
      phrases={phrases}
      audio={audio}
      voice={voice}
      access={useAccess(access)}
      focusReturn={focusReturn}
    />
  );
}

/** The first free phrase is open and silent. */
function PhrasesOnDesktop() {
  const phrases = Route.useLoaderData();
  const { access, audio, slower, stage } = Route.useRouteContext();
  const items = phraseListItems(phrases);
  return (
    <PhrasesDesktop
      items={items}
      card={phrases.find(({ id }) => id === items[0]?.id)}
      access={useAccess(access)}
      audio={audio}
      slower={slower}
      voices={usePhraseVoices()}
      memory={stage}
    />
  );
}
