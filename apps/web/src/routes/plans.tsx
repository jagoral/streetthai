import {
  createFileRoute,
  redirect,
  useLocation,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useRef } from "react";
import { countOffer } from "../features/paywall/offer.ts";
import { PaywallScreen } from "../features/paywall/paywall-screen.tsx";
import { readListSearch } from "../features/saved/list-search.parse.ts";
import { listSearch, type ListSearch } from "../features/saved/list-search.ts";
import { SavedProvider, useSavedHere } from "../features/saved/use-saved.tsx";
import { topicsList } from "../features/topics/topic-words.ts";

export interface PaywallSearch extends ListSearch {
  /** The id of the locked phrase that led here. */
  phrase?: string;
  /** The id of the locked Topic that led here. */
  topic?: string;
}

export const Route = createFileRoute("/plans")({
  ssr: false,
  validateSearch: (search): PaywallSearch => {
    const { phrase, topic } = search;
    if (typeof phrase === "string") return { phrase, ...readListSearch(search) };
    return typeof topic === "string" ? { topic } : {};
  },
  loaderDeps: ({ search: { phrase, topic, list } }) => ({ phrase, topic, list }),
  loader: async ({ deps: { phrase: phraseId, topic, list }, context: { content } }) => {
    const phrase = phraseId === undefined ? undefined : content.currentId(phraseId);
    if (content.phrases.find(({ id }) => id === phrase)?.access === "free") {
      throw redirect({
        to: "/phrases/$id",
        params: { id: phrase ?? "" },
        search: listSearch(list),
        replace: true,
      });
    }
    if (content.topics.find(({ id }) => id === topic)?.access === "free") {
      throw redirect({ to: "/topics/$id", params: { id: topic ?? "" }, replace: true });
    }
    return { phrase: phrase === undefined ? undefined : await content.getPhrase(phrase) };
  },
  component: PaywallPage,
});

function PaywallPage() {
  const { phrase } = Route.useLoaderData();
  const { list } = Route.useSearch();
  const { content, saved, firstSave, clock } = Route.useRouteContext();
  return (
    <SavedProvider
      store={saved}
      firstSave={firstSave}
      clock={clock}
      items={content.phrases}
      list={list}
      phraseId={phrase?.id}
    >
      <Paywall />
    </SavedProvider>
  );
}

function Paywall() {
  const { phrase } = Route.useLoaderData();
  const { topic: topicId = phrase?.topicId } = Route.useSearch();
  const { content, db, billingApi, paddle, clock, access, stage, clickSoundsSetting } =
    Route.useRouteContext();
  const { history } = useRouter();
  const navigate = useNavigate();
  const visit = useLocation({ select: ({ state }) => state.key });
  const left = useRef<string | undefined>(undefined);
  const saved = useSavedHere();
  const topic = content.topics.find(({ id }) => id === topicId);
  const origin =
    saved.list === "saved"
      ? ({ to: "/saved" } as const)
      : topic === undefined
        ? ({ to: "/settings" } as const)
        : ({ to: "/topics/$id", params: { id: topic.id } } as const);

  function goBack() {
    if (visit !== undefined && left.current === visit) return;
    left.current = visit;
    history.back();
  }

  return (
    <PaywallScreen
      key={phrase?.id ?? topic?.id ?? "settings"}
      connection={db}
      billingApi={billingApi}
      paddle={paddle}
      clock={clock}
      counts={countOffer(content)}
      phrase={phrase}
      topics={content.topics}
      topic={topic}
      accessStore={access}
      memory={stage}
      clickSoundsSetting={clickSoundsSetting}
      saved={saved}
      onClose={() => {
        if (history.canGoBack()) goBack();
        else void navigate({ ...origin, replace: true });
      }}
      onOpenLead={() => {
        if (phrase === undefined) {
          if (topic === undefined) return;
          if (history.canGoBack()) {
            stage.lastOpen.set(topicsList, topic.id);
            goBack();
            return;
          }
          void navigate({ to: "/topics/$id", params: { id: topic.id }, replace: true });
          return;
        }
        void navigate({
          to: "/phrases/$id",
          params: { id: phrase.id },
          search: listSearch(saved.list),
          replace: true,
        });
      }}
      onGoToSettings={() => void navigate({ to: "/settings", replace: true })}
      onSeePass={() => void navigate({ to: "/settings/pass", replace: true })}
    />
  );
}
