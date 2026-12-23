import { phraseGate } from "@streetthai/content";
import {
  Link,
  Navigate,
  Outlet,
  createFileRoute,
  notFound,
  useLocation,
} from "@tanstack/react-router";
import { useAccess } from "../billing/access-store.ts";
import { AppShell, BodyText } from "../components/app-shell.tsx";
import { ScreenFrame } from "../components/screen-frame.tsx";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { phraseListItems } from "../features/phrases/phrase-rows.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { PhrasesDesktop } from "../features/phrases/phrases-desktop.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/phrases/$id")({
  loader: async ({ params, context }) => {
    const card = await context.content.getPhrase(params.id);
    if (card === undefined) throw notFound();
    return { card, items: phraseListItems(await context.content.listPhrases()) };
  },
  component: PhrasePages,
  notFoundComponent: PhraseNotFound,
});

function PhrasePages() {
  const { db, stage } = Route.useRouteContext();
  return (
    <PhraseVoicesProvider learner={useLearnerVoiceChoice(db)} memory={stage}>
      <ByWidth phone={<PhraseOnPhone />} desktop={<PhraseOnDesktop />} />
    </PhraseVoicesProvider>
  );
}

function PhraseOnPhone() {
  const { card } = Route.useLoaderData();
  const { access } = Route.useRouteContext();
  const gate = phraseGate(card, useAccess(access));
  if (gate === "unknown") return <ScreenFrame slot="phrase-unknown">{null}</ScreenFrame>;
  if (gate === "locked") return <Navigate to="/plans" search={{ phrase: card.id }} replace />;
  return <Outlet />;
}

function PhraseOnDesktop() {
  const { card, items } = Route.useLoaderData();
  const { access: store, audio, slower, stage } = Route.useRouteContext();
  const access = useAccess(store);
  const voices = usePhraseVoices();
  const opensReplies = useLocation({ select: ({ pathname }) => pathname.endsWith("/replies") });
  if (phraseGate(card, access) === "locked") {
    return <Navigate to="/plans" search={{ phrase: card.id }} replace />;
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
    />
  );
}

function PhraseNotFound() {
  return (
    <AppShell title="Phrase not found">
      <BodyText>This phrase is not in the app.</BodyText>
      <Link to="/phrases" className="text-ui-md font-medium underline underline-offset-4">
        Back to Phrases
      </Link>
    </AppShell>
  );
}
