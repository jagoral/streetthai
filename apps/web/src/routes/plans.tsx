import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useMemo } from "react";
import { countOffer } from "../features/paywall/offer.ts";
import { PaywallScreen } from "../features/paywall/paywall-screen.tsx";
import { phraseListItems } from "../features/phrases/phrase-rows.ts";

export interface PaywallSearch {
  /** The id of the locked phrase that led here. */
  phrase?: string;
}

export const Route = createFileRoute("/plans")({
  ssr: false,
  validateSearch: ({ phrase }): PaywallSearch => (typeof phrase === "string" ? { phrase } : {}),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps, context: { content } }) => ({
    phrase: deps.phrase === undefined ? undefined : await content.getPhrase(deps.phrase),
  }),
  component: PaywallPage,
});

function PaywallPage() {
  const { phrase } = Route.useLoaderData();
  const { content, db, billingApi, paddle, clock, access, stage, clickSoundsSetting } =
    Route.useRouteContext();
  const { history } = useRouter();
  const navigate = useNavigate();
  const items = useMemo(() => phraseListItems(content.phrases), [content]);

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
      onClose={() => {
        if (history.canGoBack()) history.back();
        else void navigate({ to: phrase === undefined ? "/settings" : "/phrases", replace: true });
      }}
      onOpenPhrase={() => {
        if (phrase === undefined) return;
        void navigate({ to: "/phrases/$id", params: { id: phrase.id }, replace: true });
      }}
      onGoToSettings={() => void navigate({ to: "/settings", replace: true })}
      onSeePass={() => void navigate({ to: "/settings/pass", replace: true })}
    />
  );
}
