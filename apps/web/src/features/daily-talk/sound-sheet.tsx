import { actionClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { SwitchTrack } from "../../components/switch-track.tsx";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetTitle,
} from "../../components/ui/bottom-sheet.tsx";
import type { DeviceSwitch } from "../../lib/device-switch.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { cn } from "../../lib/utils.ts";
import type { TalkSwitches } from "./talk-switches.ts";

export interface SoundSheetProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  switches: TalkSwitches;
  /** Whether the Learner can talk where they are. The page keeps it until the visit ends, and "I can't talk here" ends it too. */
  canTalk: boolean;
  onCanTalkChange: (canTalk: boolean) => void;
  /** Puts "I hear nothing" under the switches, for somebody whose phone may be silent. */
  onHearNothing?: () => void;
}

/** The sheet "Sound": how people are heard in a talk, and whether it asks the Learner to speak. Each switch works at once. */
export function SoundSheet({
  isOpen,
  onOpenChange,
  switches,
  canTalk,
  onCanTalkChange,
  onHearNothing,
}: SoundSheetProps) {
  const neverSpeaks = useDeviceSwitch(switches.neverSpeak);
  return (
    <BottomSheet open={isOpen} onOpenChange={onOpenChange}>
      <BottomSheetContent>
        <div className="px-6 pt-1">
          <BottomSheetTitle className="text-ui-lg">Sound and speaking</BottomSheetTitle>
          <div className="divide-y divide-border pt-2 pb-4">
            <KeptSwitch kept={switches.soundOff} isOppositeOfKept>
              Sound
            </KeptSwitch>
            <KeptSwitch kept={switches.slowVoices}>Slower voices</KeptSwitch>
            <KeptSwitch kept={switches.writeVoices}>Write what people say</KeptSwitch>
            <SwitchRow
              isOn={canTalk && !neverSpeaks}
              isDisabled={neverSpeaks}
              onChange={onCanTalkChange}
            >
              I can talk here
            </SwitchRow>
            <KeptSwitch kept={switches.neverSpeak}>Never ask me to speak</KeptSwitch>
            {onHearNothing !== undefined && (
              <button
                type="button"
                onClick={onHearNothing}
                className="flex min-h-13 w-full items-center justify-between gap-4 py-2 text-left text-ui-lead touch-control"
              >
                I hear nothing
                <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={cn(actionClassName, "bg-primary text-primary-foreground")}
          >
            Done
          </button>
        </div>
      </BottomSheetContent>
    </BottomSheet>
  );
}

interface KeptSwitchProps {
  kept: DeviceSwitch;
  isOppositeOfKept?: boolean;
  children: string;
}

function KeptSwitch({ kept, isOppositeOfKept = false, children }: KeptSwitchProps) {
  const isOn = useDeviceSwitch(kept) !== isOppositeOfKept;
  return (
    <SwitchRow isOn={isOn} onChange={(next) => kept.set(next !== isOppositeOfKept)}>
      {children}
    </SwitchRow>
  );
}

interface SwitchRowProps {
  isOn: boolean;
  isDisabled?: boolean;
  onChange: (isOn: boolean) => void;
  children: string;
}

function SwitchRow({ isOn, isDisabled = false, onChange, children }: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      disabled={isDisabled}
      onClick={() => onChange(!isOn)}
      className="flex min-h-13 w-full items-center justify-between gap-4 py-2 text-left text-ui-lead touch-control disabled:text-muted-foreground"
    >
      <span className="min-w-0">{children}</span>
      <SwitchTrack isOn={isOn} />
    </button>
  );
}
