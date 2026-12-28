import { Navigate } from "@tanstack/react-router";
import { Suspense } from "react";
import {
  OtherCardPopup,
  PassButtons,
  PassNews,
  PassNotes,
  useFocusOnNewTitle,
} from "./pass-parts.tsx";
import { passPageWords } from "./pass-words.tsx";
import { SettingsScreen } from "./settings-screen.tsx";
import { usePassPage, type PassPageOptions } from "./use-pass-page.ts";

/**
 * The Learner's own Thailand Pass on a phone: what is taken next and when, or that it is cancelled or not paid. It
 * goes back to Settings when the account has none.
 */
export function PassScreen(props: PassPageOptions) {
  return (
    <Suspense fallback={<SettingsScreen slot="settings-pass">{null}</SettingsScreen>}>
      <Pass {...props} />
    </Suspense>
  );
}

function Pass(props: PassPageOptions) {
  const page = usePassPage(props);
  const words = passPageWords(page);
  const title = useFocusOnNewTitle(words?.title);
  if (words === null) {
    return page.isAsking ? (
      <SettingsScreen slot="settings-pass">{null}</SettingsScreen>
    ) : (
      <Navigate to="/settings" replace />
    );
  }
  return (
    <>
      <SettingsScreen
        slot="settings-pass"
        keepsAction
        action={words.canCancel ? <PassButtons page={page} words={words} /> : undefined}
      >
        <div className="flex flex-1 flex-col gap-4 pt-4 pb-2">
          <h1 ref={title} tabIndex={-1} className="text-ui-xl text-balance outline-none">
            {words.title}
          </h1>
          <PassNews page={page} />
          {words.body}
          <PassNotes page={page} words={words} />
        </div>
      </SettingsScreen>
      <OtherCardPopup page={page} />
    </>
  );
}
