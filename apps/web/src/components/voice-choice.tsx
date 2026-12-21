import { voices, type Voice } from "@streetthai/content";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group.tsx";

export interface VoiceChoiceProps {
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
}

/**
 * The male or female voice choice: a two-option segmented control whose selected option fills
 * with the card colour. One option is always selected.
 */
export function VoiceChoice({ voice, onVoiceChange }: VoiceChoiceProps) {
  return (
    <ToggleGroup
      aria-label="Voice"
      value={[voice]}
      onValueChange={(next) => {
        const chosen = voices.find((option) => next.includes(option));
        if (chosen !== undefined) onVoiceChange(chosen);
      }}
      spacing={1}
      className="rounded-full bg-secondary p-1"
    >
      {voices.map((option) => (
        <ToggleGroupItem
          key={option}
          value={option}
          className="h-9 min-w-16 rounded-full px-3.5 text-ui-sm text-secondary-foreground hover:bg-card/60 aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-foreground"
        >
          {voiceLabels[option]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

const voiceLabels = { male: "Male", female: "Female" } as const satisfies Record<Voice, string>;
