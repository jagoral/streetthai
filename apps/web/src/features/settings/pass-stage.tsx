import { Navigate } from "@tanstack/react-router";
import type { PaddleCheckoutAdapter } from "../../billing/paddle-adapter.ts";
import {
  OtherCardPopup,
  PassButtons,
  PassNews,
  PassNotes,
  useFocusOnNewTitle,
} from "./pass-parts.tsx";
import { passPageWords } from "./pass-words.tsx";
import { SettingsDesktop, type SettingsListProps } from "./settings-desktop.tsx";
import { SettingsTitle } from "./settings-stage.tsx";
import { usePassPage } from "./use-pass-page.ts";

export interface PassStageProps extends SettingsListProps {
  paddle: PaddleCheckoutAdapter;
}

/** The Learner's own Thailand Pass on a desktop. It goes back to Settings when the account has none. */
export function PassStage({ paddle, ...list }: PassStageProps) {
  return (
    <SettingsDesktop open="pass" {...list}>
      <Pass paddle={paddle} {...list} />
    </SettingsDesktop>
  );
}

function Pass({ connection, billingApi, paddle, clock }: PassStageProps) {
  const page = usePassPage({ connection, billingApi, paddle, clock });
  const words = passPageWords(page);
  const title = useFocusOnNewTitle(words?.title);
  if (words === null) return page.isAsking ? null : <Navigate to="/settings" replace />;
  return (
    <>
      <SettingsTitle title={title}>{words.title}</SettingsTitle>
      <div className="flex max-w-150 shrink-0 flex-col gap-5 pt-5">
        <PassNews page={page} />
        {words.body}
        <PassNotes page={page} words={words} />
        {words.canCancel && <PassButtons page={page} words={words} />}
      </div>
      <OtherCardPopup page={page} />
    </>
  );
}
