import { phraseGate, type TopicPhrase } from "@streetthai/content";
import { Navigate, createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { ScreenFrame } from "../components/screen-frame.tsx";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { PhrasePageOnPhone } from "../features/phrases/phrase-page-on-phone.tsx";
import { PhraseVoicesProvider, usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { PhrasesDesktop } from "../features/phrases/phrases-desktop.tsx";
import { useAtReplies } from "../features/phrases/use-at-replies.ts";
import { readListSearch } from "../features/saved/list-search.parse.ts";
import { listSearch, originSearch } from "../features/saved/list-search.ts";
import { useListName, useSetBehind } from "../features/saved/use-list-name.ts";
import { SavedProvider, useSavedHere } from "../features/saved/use-saved.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/phrases/$id")({
  validateSearch: readListSearch,
  loaderDeps: ({ search: { list, set, from } }) => ({ list, set, from }),
  loader: async ({ params, deps, context: { content } }) => {
    const id = content.currentId(params.id);
    if (id !== params.id) {
      throw redirect({
        to: "/phrases/$id",
        params: { id },
        search: listSearch(
          deps.list,
          deps.set === undefined ? undefined : { id: deps.set, ...originSearch(deps.from) },
        ),
        replace: true,
      });
    }
    const card = await content.getPhrase(id);
    if (card === undefined) throw notFound();
    return { card };
  },
  component: PhrasePages,
});

function PhrasePages() {
  const { card } = Route.useLoaderData();
  const { content, db, stage, saved, firstSave, clock, listScroll } = Route.useRouteContext();
  const list = useListName();
  const { list: otherList, set } = Route.useSearch();
  useRememberPlace(card, otherList === undefined && set === undefined);
  return (
    <PhraseVoicesProvider learner={useLearnerVoiceChoice(db)} memory={stage}>
      <SavedProvider
        store={saved}
        firstSave={firstSave}
        clock={clock}
        items={content.phrases}
        list={list}
        phraseId={card.id}
        onFirstSave={() => listScroll.forget("phrases")}
      >
        <ByWidth phone={<PhraseOnPhone />} desktop={<PhraseOnDesktop />} />
      </SavedProvider>
    </PhraseVoicesProvider>
  );
}

/** An open phrase is the Learner's new place in its Topic, unless they came from another list or it is locked. */
function useRememberPlace(card: TopicPhrase, isInTopic: boolean): void {
  const { access, places } = Route.useRouteContext();
  const counts = phraseGate(card, useAccess(access)) === "open" && isInTopic;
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
  return <PhrasePageOnPhone />;
}

function PhraseOnDesktop() {
  const { card } = Route.useLoaderData();
  const { access: store, content, audio, slower, stage } = Route.useRouteContext();
  const access = useAccess(store);
  const topic = content.topics.find(({ id }) => id === card.topicId);
  const voices = usePhraseVoices();
  const saved = useSavedHere();
  const set = useSetBehind(content.wordSets);
  const opensReplies = useAtReplies();
  if (phraseGate(card, access) === "locked") {
    return <Navigate to="/plans" search={{ phrase: card.id, ...listSearch(saved.list) }} replace />;
  }
  if (topic === undefined) return null;
  return (
    <PhrasesDesktop
      topic={topic}
      card={card}
      access={access}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      startWithReply={opensReplies ? 0 : undefined}
      saved={saved}
      set={set}
    />
  );
}
