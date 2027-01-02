import { useState } from "react";
import type { ClickSoundsSetting } from "../../audio/click-sounds-setting.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useSignIn } from "../account/use-sign-in.ts";
import { AccountStage } from "./account-stage.tsx";
import { SettingsView, type SettingsViewProps } from "./settings-view.tsx";

export interface SettingsHomeProps extends Omit<
  SettingsViewProps,
  "signIn" | "isSignInOpen" | "onSignInOpenChange"
> {
  memory: StageMemory;
  clickSoundsSetting: ClickSoundsSetting;
  cannotReadSaved?: boolean;
}

/**
 * Settings itself: the list of rows on a phone, and the account beside the list on a desktop. Both show
 * the same sign-in, so a window that changes its width keeps the email and the code step.
 */
export function SettingsHome({
  memory,
  clickSoundsSetting,
  cannotReadSaved = false,
  ...view
}: SettingsHomeProps) {
  const { connection, billingApi, clock } = view;
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const signIn = useSignIn({
    billingApi,
    openDb: async () => (await connection.open()).db,
    clock,
    onSignedIn: () => {},
    onDone: () => setIsSignInOpen(false),
  });
  return (
    <ByWidth
      phone={
        <SettingsView
          signIn={signIn}
          isSignInOpen={isSignInOpen}
          onSignInOpenChange={setIsSignInOpen}
          {...view}
        />
      }
      desktop={
        <AccountStage
          connection={connection}
          billingApi={billingApi}
          clock={clock}
          memory={memory}
          clickSoundsSetting={clickSoundsSetting}
          signIn={signIn}
          leftProgress={view.leftProgress}
          unclaimed={view.unclaimed}
          cannotReadSaved={cannotReadSaved}
          copy={view.copy}
        />
      }
    />
  );
}
