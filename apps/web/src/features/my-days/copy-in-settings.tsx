import { useNavigate } from "@tanstack/react-router";
import { SettingsRowContent, settingsRowClassName } from "../settings/settings-row.tsx";
import { where } from "../three-places/where.ts";
import { openCopyName } from "./days-words.ts";
import { OpenCopyButton } from "./open-copy-button.tsx";

/** The row of Settings that brings kept days back. *My days* opens then, and its bar says what came of it. */
export function CopyInSettings() {
  const navigate = useNavigate();
  return (
    <OpenCopyButton
      className={settingsRowClassName}
      onRead={() => void navigate({ to: where.days })}
    >
      <SettingsRowContent title={openCopyName} detail="Days that you kept from My days" />
    </OpenCopyButton>
  );
}
