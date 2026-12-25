import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { SavedScreen } from "../features/saved/saved-screen.tsx";
import { savedTitle } from "../features/saved/saved-words.ts";
import { useSavedRows, useSavedView } from "../features/saved/use-saved.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { ListPane, ListStage } from "../stage/list-stage.tsx";
import { StageFrame } from "../stage/stage-frame.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/saved")({
  head: () => pageTitle(savedTitle),
  component: SavedPage,
});

/** When the device cannot read its saves there is nothing to show here, so Phrases opens instead. */
function SavedPage() {
  const { saved } = Route.useRouteContext();
  if (useSavedView(saved).hasFailed) return <Navigate to="/phrases" replace />;
  return <ByWidth phone={<SavedOnPhone />} desktop={<SavedOnDesktop />} />;
}

function SavedOnPhone() {
  const { access, audio, clock, content, db, focusReturn, listScroll, saved, stage } =
    Route.useRouteContext();
  useLayoutEffect(() => listScroll.follow("saved"), [listScroll]);
  return (
    <SavedScreen
      rows={useSavedRows(saved, content.phrases)}
      content={content}
      clock={clock}
      audio={audio}
      voice={useLearnerVoice(db)}
      access={useAccess(access)}
      focusReturn={focusReturn}
      memory={stage}
      onBack={() => listScroll.returnTo("phrases")}
    />
  );
}

/** A desktop shows Saved beside an open phrase: the last saved one, or the first of all. */
function SavedOnDesktop() {
  const { content, saved, stage } = Route.useRouteContext();
  const rows = useSavedRows(saved, content.phrases);
  const first = rows?.[0] ?? content.phrases[0];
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
