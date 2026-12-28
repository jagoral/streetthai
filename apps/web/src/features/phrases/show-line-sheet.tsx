import type { PhraseLine } from "@streetthai/content";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import {
  ShowThaiSheet,
  showThaiGutter,
  type ShowThaiSheetProps,
} from "../../components/show-thai-sheet.tsx";
import { ThaiToShow } from "../../components/thai-to-show.tsx";
import { Sheet } from "../../components/ui/sheet.tsx";
import { cn } from "../../lib/utils.ts";

export interface ShowLineSheetProps extends Pick<ShowThaiSheetProps, "finalFocus"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meaning: string;
  /** The learner's own line. */
  line: PhraseLine;
  /** The playback of that line. */
  playback: ClipPlayback;
}

/** Show to a local: the Thai of a phrase over the whole screen, for somebody else to read or hear. */
export function ShowLineSheet({
  open,
  onOpenChange,
  meaning,
  line,
  playback,
  finalFocus,
}: ShowLineSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <ShowThaiSheet
        title={meaning}
        playback={playback}
        clipSource={line.clip?.source}
        finalFocus={finalFocus}
      >
        <div
          className={cn(
            showThaiGutter,
            "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pt-4 wrap-anywhere",
          )}
        >
          <p className="text-ui-md text-muted-foreground">{meaning}</p>
          <div className="my-auto py-6">
            <ThaiToShow line={line} />
          </div>
        </div>
      </ShowThaiSheet>
    </Sheet>
  );
}
