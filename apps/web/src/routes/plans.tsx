import { where } from "../features/three-places/where.ts";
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
import {
  foundInList,
  listSearch,
  simpleSearch,
  wayToFound,
  type ListSearch,
} from "../features/saved/list-search.ts";
import { useListName, useSimpleBehind } from "../features/saved/use-list-name.ts";
import { useReturnToRow } from "../features/phrases/also-say.tsx";
import { SavedProvider, useSavedHere } from "../features/saved/use-saved.tsx";
import { topicsList } from "../features/topics/topic-words.ts";
import { LearnerLinesProvider } from "../features/lines/use-learner-lines.tsx";
import { placeOfTopic } from "../features/phrases-place/place-of-topic.ts";
import { PlacesPane } from "../features/phrases-place/places-pane.tsx";
import { passName } from "../features/paywall/pass-name.ts";
import { pageTitle } from "../lib/page-title.ts";

export interface PaywallSearch extends ListSearch {
  /** The id of the locked phrase that led here. */
  phrase?: string;
  /** The id of the locked Topic that led here. */
  topic?: string;
  /** The id of the locked Word Set that led here. */
  set?: string;
}

export const Route = createFileRoute("/plans")({
  ssr: false,
  validateSearch: (search): PaywallSearch => {
    const { phrase, topic, set } = search;
    if (typeof phrase === "string") return { phrase, ...readListSearch(search) };
    if (typeof topic === "string") return { topic };
    return typeof set === "string" ? { set } : {};
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ deps, context: { content } }) => {
    const { phrase: phraseId, topic, set } = deps;
    const phrase = phraseId === undefined ? undefined : content.currentId(phraseId);
    if (content.phrases.find(({ id }) => id === phrase)?.access === "free") {
      throw redirect({
        to: "/phrases/$id",
        params: { id: phrase ?? "" },
        search: readListSearch({ ...deps }),
        replace: true,
      });
    }
    if (phrase !== undefined) return { phrase: await content.getPhrase(phrase) };
    if (content.topics.find(({ id }) => id === topic)?.access === "free") {
      throw redirect({ to: "/topics/$id", params: { id: topic ?? "" }, replace: true });
    }
    if (content.wordSets.find(({ id }) => id === set)?.access === "free") {
      throw redirect({ to: "/phrases/words/$id", params: { id: set ?? "" }, replace: true });
    }
    return { phrase: undefined };
  },
  head: () => pageTitle(passName),
  component: PaywallPage,
});

function PaywallPage() {
  const { phrase } = Route.useLoaderData();
  const list = useListName();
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
  const { topic: wantedTopic, set: setId } = Route.useSearch();
  const { content, db, billingApi, paddle, payments, clock, access, stage, clickSoundsSetting } =
    Route.useRouteContext();
  const { history } = useRouter();
  const navigate = useNavigate();
  const visit = useLocation({ select: ({ state }) => state.key });
  const left = useRef<string | undefined>(undefined);
  const saved = useSavedHere();
  const simple = useSimpleBehind(content, phrase?.id);
  useReturnToRow(simple, stage);
  const set = phrase === undefined ? content.wordSets.find(({ id }) => id === setId) : undefined;
  const topicId = phrase?.topicId ?? wantedTopic ?? set?.topicId;
  const found = content.topics.find(({ id }) => id === topicId);
  const topic = found && { ...found, title: set?.title ?? found.title };
  const openRow = saved.list === "saved" ? "saved" : placeOfTopic(topicId)?.id;
  const foundIn = foundInList(saved.list);
  const origin =
    simple !== undefined
      ? ({ to: "/phrases/$id", params: { id: simple.id }, search: simple.search } as const)
      : saved.list === "saved"
        ? ({ to: where.lines, search: { show: "saved" } } as const)
        : foundIn !== undefined
          ? ({ to: wayToFound(foundIn).link.to } as const)
          : topic === undefined
            ? ({ to: "/settings" } as const)
            : set !== undefined
              ? ({ to: "/phrases/words/$id", params: { id: set.id } } as const)
              : ({ to: "/topics/$id", params: { id: topic.id } } as const);

  function goBack() {
    if (visit !== undefined && left.current === visit) return;
    left.current = visit;
    history.back();
  }

  return (
    <PaywallScreen
      key={phrase?.id ?? set?.id ?? topic?.id ?? "settings"}
      connection={db}
      billingApi={billingApi}
      paddle={paddle}
      payments={payments}
      clock={clock}
      counts={countOffer(content)}
      phrase={phrase}
      listOfPhrases={(isResting) => (
        <LearnerLinesProvider>
          <PlacesPane openId={openRow} waiting={isResting} />
        </LearnerLinesProvider>
      )}
      sets={content.wordSets}
      set={set}
      topic={topic}
      accessStore={access}
      memory={stage}
      clickSoundsSetting={clickSoundsSetting}
      saved={saved}
      onClose={() => {
        if (history.canGoBack()) goBack();
        else {
          if (simple !== undefined) stage.returnsTo = { id: simple.id, step: undefined };
          void navigate({ ...origin, replace: true });
        }
      }}
      onOpenLead={() => {
        if (phrase === undefined) {
          if (topic === undefined) return;
          if (history.canGoBack()) {
            if (set === undefined) stage.lastOpen.set(topicsList, topic.id);
            goBack();
            return;
          }
          void navigate({ ...origin, replace: true });
          return;
        }
        void navigate({
          to: "/phrases/$id",
          params: { id: phrase.id },
          search: { ...listSearch(saved.list), ...simpleSearch(simple) },
          replace: true,
        });
      }}
      onSeePass={() => void navigate({ to: "/settings/pass", replace: true })}
    />
  );
}
