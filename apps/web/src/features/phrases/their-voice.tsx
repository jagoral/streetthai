import type { Voice } from "@streetthai/content";

/** The voice that a tap on the row changes to. */
export const otherVoice = { male: "female", female: "male" } as const satisfies Record<
  Voice,
  Voice
>;

export interface TheirVoiceInMenuProps {
  voice: Voice;
}

/** What the row of the voice that answers says in every menu. */
export function TheirVoiceInMenu({ voice }: TheirVoiceInMenuProps) {
  return (
    <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
      <span>Their voice</span>{" "}
      <span className="text-ui-md text-muted-foreground">{voiceNames[voice]}</span>
    </span>
  );
}

const voiceNames = { male: "Male", female: "Female" } as const satisfies Record<Voice, string>;
