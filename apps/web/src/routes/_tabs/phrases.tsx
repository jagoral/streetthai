import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useAccess } from "../../billing/access-store.ts";
import {
  useLearnerVoice,
  useLearnerVoiceChoice,
} from "../../features/learner/use-learner-voice.ts";
import { loadPhrasesTab } from "../../features/phrases/phrase-cards.ts";
import { phraseListItems } from "../../features/phrases/phrase-rows.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../../features/phrases/phrase-voices.tsx";
import { PhrasesTab } from "../../features/phrases/phrases-tab.tsx";
import { PhrasesDesktop } from "../../features/phrases/phrases-desktop.tsx";
import { ByWidth } from "../../stage/by-width.tsx";

export const Route = createFileRoute("/_tabs/phrases")({
  loader: ({ context }) => loadPhrasesTab(context),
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
  const free = Route.useLoaderData();
  const { access, audio, clock, content, db, focusReturn } = Route.useRouteContext();
  return (
    <PhrasesTab
      content={content}
      free={free}
      clock={clock}
      audio={audio}
      voice={useLearnerVoice(db)}
      access={useAccess(access)}
      focusReturn={focusReturn}
    />
  );
}

/** The first free phrase is open and silent. */
function PhrasesOnDesktop() {
  const cards = Route.useLoaderData();
  const { access, audio, content, slower, stage } = Route.useRouteContext();
  const items = useMemo(() => phraseListItems(content.phrases), [content]);
  return (
    <PhrasesDesktop
      items={items}
      card={cards.find(({ id }) => id === items[0]?.id)}
      access={useAccess(access)}
      audio={audio}
      slower={slower}
      voices={usePhraseVoices()}
      memory={stage}
    />
  );
}
