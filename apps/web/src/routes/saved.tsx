import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { phraseListItems } from "../features/phrases/phrase-rows.ts";
import { SavedScreen } from "../features/saved/saved-screen.tsx";
import { savedTitle } from "../features/saved/saved-words.ts";
import { useSavedRows, useSavedView } from "../features/saved/use-saved.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { ListPane, ListStage } from "../stage/list-stage.tsx";
import { StageFrame } from "../stage/stage-frame.tsx";

export const Route = createFileRoute("/saved")({
  loader: async ({ context }) => {
    const cards = await context.content.listPhrases();
    return { cards, items: phraseListItems(cards) };
  },
  component: SavedPage,
});

/** When the device cannot read its saves there is nothing to show here, so Phrases opens instead. */
function SavedPage() {
  const { saved } = Route.useRouteContext();
  if (useSavedView(saved).hasFailed) return <Navigate to="/phrases" replace />;
  return <ByWidth phone={<SavedOnPhone />} desktop={<SavedOnDesktop />} />;
}

function SavedOnPhone() {
  const { cards, items } = Route.useLoaderData();
  const { access, audio, db, focusReturn, listScroll, saved } = Route.useRouteContext();
  useLayoutEffect(() => listScroll.follow("saved"), [listScroll]);
  return (
    <SavedScreen
      rows={useSavedRows(saved, items)}
      cards={cards}
      audio={audio}
      voice={useLearnerVoice(db)}
      access={useAccess(access)}
      focusReturn={focusReturn}
      onBack={() => listScroll.returnTo("phrases")}
    />
  );
}

/** A desktop shows Saved beside an open phrase: the last saved one, or the first of Phrases. */
function SavedOnDesktop() {
  const { items } = Route.useLoaderData();
  const { saved, stage } = Route.useRouteContext();
  const rows = useSavedRows(saved, items);
  const first = rows?.[0] ?? items[0];
  if (rows !== undefined && first !== undefined) {
    return (
      <Navigate to="/phrases/$id" params={{ id: first.id }} search={{ list: "saved" }} replace />
    );
  }
  return (
    <ListStage
      list={
        <ListPane title={savedTitle} openId={undefined} memory={stage}>
          {null}
        </ListPane>
      }
    >
      <StageFrame>{null}</StageFrame>
    </ListStage>
  );
}
