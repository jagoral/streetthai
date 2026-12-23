import { voices, type Voice } from "@streetthai/content";
import { cn } from "../lib/utils.ts";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group.tsx";

export interface VoiceChoiceProps {
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  label?: string;
  optionLabels?: Readonly<Record<Voice, string>>;
  fullWidth?: boolean;
}

/**
 * The male or female voice choice: a two-option segmented control whose selected option fills
 * with the card colour. One option is always selected. The polite word choice reuses it with the
 * particle of each voice as the option label, as a full-width control with equal halves.
 */
export function VoiceChoice({
  voice,
  onVoiceChange,
  label = "Voice",
  optionLabels = voiceLabels,
  fullWidth = false,
}: VoiceChoiceProps) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[voice]}
      onValueChange={(next) => {
        const chosen = voices.find((option) => next.includes(option));
        if (chosen !== undefined) onVoiceChange(chosen);
      }}
      spacing={1}
      className={cn(
        "max-w-full rounded-full bg-secondary p-1 dark:bg-muted",
        fullWidth && "w-full",
      )}
    >
      {voices.map((option) => (
        <ToggleGroupItem
          key={option}
          value={option}
          className={cn(
            "h-11 min-w-14 shrink rounded-full px-3 text-ui-sm text-secondary-foreground hover:bg-card/60 aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-foreground dark:hover:bg-foreground/8 dark:aria-pressed:bg-foreground/16",
            fullWidth && "flex-1 font-sound text-ui-md",
          )}
        >
          {optionLabels[option]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

const voiceLabels = { male: "Male", female: "Female" } as const satisfies Record<Voice, string>;
