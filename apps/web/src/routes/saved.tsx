import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useTopicAccess } from "../billing/last-access.ts";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { NothingSavedYet } from "../features/saved/nothing-saved-yet.tsx";
import { SavedPane } from "../features/saved/saved-pane.tsx";
import { rowToOpen } from "../features/saved/saved-rows.ts";
import { SavedScreen } from "../features/saved/saved-screen.tsx";
import { nothingSavedHelpOnStage, savedTitle } from "../features/saved/saved-words.ts";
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
      isInAccount={saved.isInAccount()}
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

/**
 * A desktop shows Saved beside the last saved phrase that the Learner may open. With nothing saved, the stage
 * says so. While the access is unknown, the stage is empty when the phrase depends on it.
 */
function SavedOnDesktop() {
  const { access, content, lastAccess, saved, stage } = Route.useRouteContext();
  const listAccess = useTopicAccess(useAccess(access), lastAccess);
  const rows = useSavedRows(saved, content.phrases);
  const first = rows && rowToOpen(rows, listAccess);
  if (first !== undefined) {
    return (
      <Navigate to="/phrases/$id" params={{ id: first.id }} search={{ list: "saved" }} replace />
    );
  }
  if (rows !== undefined) {
    return (
      <ListStage
        list={
          <SavedPane
            saved={{ rows, walk: rows, isInAccount: saved.isInAccount() }}
            openId={undefined}
            access={listAccess}
            memory={stage}
          />
        }
      >
        <StageFrame className="items-center justify-center pb-16">
          {rows.length === 0 && <NothingSavedYet help={nothingSavedHelpOnStage} />}
        </StageFrame>
      </ListStage>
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
