import { createFileRoute } from "@tanstack/react-router";
import { useLayoutEffect, useMemo } from "react";
import { useAccess } from "../../billing/access-store.ts";
import {
  useLearnerVoice,
  useLearnerVoiceChoice,
} from "../../features/learner/use-learner-voice.ts";
import { loadPhrasesTab } from "../../features/phrases/phrase-cards.ts";
import { phraseListItems, type PhraseListItem } from "../../features/phrases/phrase-rows.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../../features/phrases/phrase-voices.tsx";
import { PhrasesTab } from "../../features/phrases/phrases-tab.tsx";
import { PhrasesDesktop } from "../../features/phrases/phrases-desktop.tsx";
import { SavedProvider, useSavedHere, useSavedRows } from "../../features/saved/use-saved.tsx";
import { ByWidth } from "../../stage/by-width.tsx";

export const Route = createFileRoute("/_tabs/phrases")({
  loader: ({ context }) => loadPhrasesTab(context),
  component: PhrasesPage,
});

function PhrasesPage() {
  const { content, db, stage, saved, firstSave, clock } = Route.useRouteContext();
  const items = useMemo(() => phraseListItems(content.phrases), [content]);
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
  const free = Route.useLoaderData();
  const { access, audio, clock, content, db, focusReturn, listScroll, saved } =
    Route.useRouteContext();
  const rows = useSavedRows(saved, items);
  useLayoutEffect(() => listScroll.follow("phrases"), [listScroll]);
  return (
    <PhrasesTab
      content={content}
      free={free}
      clock={clock}
      audio={audio}
      voice={useLearnerVoice(db)}
      access={useAccess(access)}
      focusReturn={focusReturn}
      savedCount={rows?.length}
    />
  );
}

/** The first free phrase is open and silent. */
function PhrasesOnDesktop({ items }: PhrasesProps) {
  const cards = Route.useLoaderData();
  const { access, audio, slower, stage } = Route.useRouteContext();
  return (
    <PhrasesDesktop
      items={items}
      card={cards.find(({ id }) => id === items[0]?.id)}
      access={useAccess(access)}
      audio={audio}
      slower={slower}
      voices={usePhraseVoices()}
      memory={stage}
      saved={useSavedHere()}
    />
  );
}
