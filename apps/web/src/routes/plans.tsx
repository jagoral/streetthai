import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { countOffer } from "../features/paywall/offer.ts";
import { PaywallScreen } from "../features/paywall/paywall-screen.tsx";

export interface PaywallSearch {
  /** The id of the locked phrase that led here. */
  phrase?: string;
}

export const Route = createFileRoute("/plans")({
  ssr: false,
  validateSearch: ({ phrase }): PaywallSearch => (typeof phrase === "string" ? { phrase } : {}),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps, context: { content } }) => ({
    counts: await countOffer(content),
    phrase: deps.phrase === undefined ? undefined : await content.getPhrase(deps.phrase),
  }),
  component: PaywallPage,
});

function PaywallPage() {
  const { counts, phrase } = Route.useLoaderData();
  const { db, billingApi, paddle, clock } = Route.useRouteContext();
  const { history } = useRouter();
  const navigate = useNavigate();

  return (
    <PaywallScreen
      connection={db}
      billingApi={billingApi}
      paddle={paddle}
      clock={clock}
      counts={counts}
      phrase={phrase}
      onClose={() => {
        if (history.canGoBack()) history.back();
        else void navigate({ to: phrase === undefined ? "/settings" : "/phrases", replace: true });
      }}
      onOpenPhrase={() => {
        if (phrase === undefined) return;
        void navigate({ to: "/phrases/$id", params: { id: phrase.id }, replace: true });
      }}
      onGoToSettings={() => void navigate({ to: "/settings", replace: true })}
    />
  );
}
