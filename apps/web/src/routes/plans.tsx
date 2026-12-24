import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useMemo } from "react";
import { countOffer } from "../features/paywall/offer.ts";
import { PaywallScreen } from "../features/paywall/paywall-screen.tsx";
import { phraseListItems, type PhraseListItem } from "../features/phrases/phrase-rows.ts";
import { readListSearch } from "../features/saved/list-search.parse.ts";
import { listSearch, type ListSearch } from "../features/saved/list-search.ts";
import { SavedProvider, useSavedHere } from "../features/saved/use-saved.tsx";

export interface PaywallSearch extends ListSearch {
  /** The id of the locked phrase that led here. */
  phrase?: string;
}

export const Route = createFileRoute("/plans")({
  ssr: false,
  validateSearch: (search): PaywallSearch => {
    const { phrase } = search;
    return typeof phrase === "string" ? { phrase, ...readListSearch(search) } : {};
  },
  loaderDeps: ({ search: { phrase } }) => ({ phrase }),
  loader: async ({ deps, context: { content } }) => ({
    phrase: deps.phrase === undefined ? undefined : await content.getPhrase(deps.phrase),
  }),
  component: PaywallPage,
});

function PaywallPage() {
  const { phrase } = Route.useLoaderData();
  const { list } = Route.useSearch();
  const { content, saved, firstSave, clock } = Route.useRouteContext();
  const items = useMemo(() => phraseListItems(content.phrases), [content]);
  return (
    <SavedProvider
      store={saved}
      firstSave={firstSave}
      clock={clock}
      items={items}
      list={list}
      phraseId={phrase?.id}
    >
      <Paywall items={items} />
    </SavedProvider>
  );
}

interface PaywallProps {
  items: readonly PhraseListItem[];
}

function Paywall({ items }: PaywallProps) {
  const { phrase } = Route.useLoaderData();
  const { content, db, billingApi, paddle, clock, access, stage, clickSoundsSetting } =
    Route.useRouteContext();
  const { history } = useRouter();
  const navigate = useNavigate();
  const saved = useSavedHere();
  const list = saved.list === "saved" ? "/saved" : "/phrases";

  return (
    <PaywallScreen
      key={phrase?.id ?? "settings"}
      connection={db}
      billingApi={billingApi}
      paddle={paddle}
      clock={clock}
      counts={countOffer(content)}
      phrase={phrase}
      items={items}
      accessStore={access}
      memory={stage}
      clickSoundsSetting={clickSoundsSetting}
      saved={saved}
      onClose={() => {
        if (history.canGoBack()) history.back();
        else void navigate({ to: phrase === undefined ? "/settings" : list, replace: true });
      }}
      onOpenPhrase={() => {
        if (phrase === undefined) return;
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
