import { createFileRoute } from "@tanstack/react-router";
import { useLayoutEffect, useMemo } from "react";
import { useAccess } from "../../billing/access-store.ts";
import {
  useLearnerVoice,
  useLearnerVoiceChoice,
} from "../../features/learner/use-learner-voice.ts";
import { PhraseList } from "../../features/phrases/phrase-list.tsx";
import { phraseListItems, type PhraseListItem } from "../../features/phrases/phrase-rows.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../../features/phrases/phrase-voices.tsx";
import { PhrasesDesktop } from "../../features/phrases/phrases-desktop.tsx";
import { SavedProvider, useSavedHere, useSavedRows } from "../../features/saved/use-saved.tsx";
import { ByWidth } from "../../stage/by-width.tsx";

export const Route = createFileRoute("/_tabs/phrases")({
  loader: ({ context }) => context.content.listPhrases(),
  component: PhrasesPage,
});

function PhrasesPage() {
  const phrases = Route.useLoaderData();
  const { db, stage, saved, firstSave, clock } = Route.useRouteContext();
  const items = useMemo(() => phraseListItems(phrases), [phrases]);
  return (
    <ByWidth
      phone={<PhrasesOnPhone items={items} />}
      desktop={
        <PhraseVoicesProvider learner={useLearnerVoiceChoice(db)} memory={stage}>
          <SavedProvider
            store={saved}
            firstSave={firstSave}
            clock={clock}
            items={items}
            list={undefined}
            phraseId={items[0]?.id}
          >
            <PhrasesOnDesktop items={items} />
          </SavedProvider>
        </PhraseVoicesProvider>
      }
    />
  );
}

interface PhrasesProps {
  items: readonly PhraseListItem[];
}

function PhrasesOnPhone({ items }: PhrasesProps) {
  const phrases = Route.useLoaderData();
  const { access, audio, db, focusReturn, listScroll, saved } = Route.useRouteContext();
  const voice = useLearnerVoice(db);
  const rows = useSavedRows(saved, items);
  useLayoutEffect(() => listScroll.follow("phrases"), [listScroll]);
  return (
    <PhraseList
      phrases={phrases}
      audio={audio}
      voice={voice}
      access={useAccess(access)}
      focusReturn={focusReturn}
      savedCount={rows?.length}
    />
  );
}

/** The first free phrase is open and silent. */
function PhrasesOnDesktop({ items }: PhrasesProps) {
  const phrases = Route.useLoaderData();
  const { access, audio, slower, stage } = Route.useRouteContext();
  return (
    <PhrasesDesktop
      items={items}
      card={phrases.find(({ id }) => id === items[0]?.id)}
      access={useAccess(access)}
      audio={audio}
      slower={slower}
      voices={usePhraseVoices()}
      memory={stage}
      saved={useSavedHere()}
    />
  );
}
