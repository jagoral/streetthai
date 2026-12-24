import { phraseGate, type TopicPhrase } from "@streetthai/content";
import { Navigate, Outlet, createFileRoute, notFound, useLocation } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useAccess } from "../billing/access-store.ts";
import { ScreenFrame } from "../components/screen-frame.tsx";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { phraseListItems } from "../features/phrases/phrase-rows.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { PhrasesDesktop } from "../features/phrases/phrases-desktop.tsx";
import { readListSearch } from "../features/saved/list-search.parse.ts";
import { listSearch, type PhraseListName } from "../features/saved/list-search.ts";
import { useListName } from "../features/saved/use-list-name.ts";
import { SavedProvider, useSavedHere } from "../features/saved/use-saved.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/phrases/$id")({
  validateSearch: readListSearch,
  loader: async ({ params, context }) => {
    const card = await context.content.getPhrase(params.id);
    if (card === undefined) throw notFound();
    return { card };
  },
  component: PhrasePages,
});

function PhrasePages() {
  const { card } = Route.useLoaderData();
  const { content, db, stage, saved, firstSave, clock, listScroll } = Route.useRouteContext();
  const items = useMemo(() => phraseListItems(content.phrases), [content]);
  const list = useListName();
  useRememberPlace(card, Route.useSearch().list);
  return (
    <PhraseVoicesProvider learner={useLearnerVoiceChoice(db)} memory={stage}>
      <SavedProvider
        store={saved}
        firstSave={firstSave}
        clock={clock}
        items={items}
        list={list}
        phraseId={card.id}
        onFirstSave={() => listScroll.forget("phrases")}
      >
        <ByWidth phone={<PhraseOnPhone />} desktop={<PhraseOnDesktop />} />
      </SavedProvider>
    </PhraseVoicesProvider>
  );
}

/** An open phrase is the Learner's new place in its Topic, unless they are in Saved or it is locked. */
function useRememberPlace(card: TopicPhrase, list: PhraseListName | undefined): void {
  const { access, places } = Route.useRouteContext();
  const counts = phraseGate(card, useAccess(access)) === "open" && list === undefined;
  useEffect(() => {
    if (counts) places.open(card);
  }, [card, counts, places]);
}

function PhraseOnPhone() {
  const { card } = Route.useLoaderData();
  const { access } = Route.useRouteContext();
  const { list } = useSavedHere();
  const gate = phraseGate(card, useAccess(access));
  if (gate === "unknown") return <ScreenFrame slot="phrase-unknown">{null}</ScreenFrame>;
  if (gate === "locked") {
    return <Navigate to="/plans" search={{ phrase: card.id, ...listSearch(list) }} replace />;
  }
  return <Outlet />;
}

function PhraseOnDesktop() {
  const { card } = Route.useLoaderData();
  const { access: store, content, audio, slower, stage } = Route.useRouteContext();
  const access = useAccess(store);
  const items = useMemo(() => phraseListItems(content.phrases), [content]);
  const voices = usePhraseVoices();
  const saved = useSavedHere();
  const opensReplies = useLocation({ select: ({ pathname }) => pathname.endsWith("/replies") });
  if (phraseGate(card, access) === "locked") {
    return <Navigate to="/plans" search={{ phrase: card.id, ...listSearch(saved.list) }} replace />;
  }
  return (
    <PhrasesDesktop
      items={items}
      card={card}
      access={access}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      startWithReply={opensReplies ? 0 : undefined}
      saved={saved}
    />
  );
}
