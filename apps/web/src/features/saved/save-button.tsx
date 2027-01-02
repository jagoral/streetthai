import { iconButtonClassName } from "../../components/action-class.ts";
import { Toggle } from "../../components/ui/toggle.tsx";
import { useTapBeforeApp } from "../../lib/early-tap.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { Bookmark } from "./bookmark.tsx";
import type { PhraseSave } from "./use-saved.tsx";

export interface SaveButtonProps {
  save: PhraseSave;
  /** Keeps the button still, as while a payment runs. */
  waiting?: boolean;
  /**
   * Whether a reply is the large line. Save keeps the learner's own phrase, so beside a reply it would seem to
   * keep the reply. It is out of reach then, and its place stays free.
   */
  isAway?: boolean;
}

/** Finds Save, which can lose the focus when a reply becomes large. */
export const saveSlot = "save";

/** Save on a phone, a bookmark beside More. A clip that plays goes on. */
export function SaveButton({ save, waiting = false, isAway = false }: SaveButtonProps) {
  const button = useTapBeforeApp(save.keep);
  return (
    <button
      ref={button}
      type="button"
      data-slot={saveSlot}
      aria-label={saveName}
      aria-pressed={save.isSaved}
      aria-disabled={waiting}
      onClick={waiting ? undefined : save.toggle}
      className={cn(iconButtonClassName, waitingClassName, isAway && "invisible")}
    >
      <Bookmark saved={save.isSaved} moves={save.moves} className="size-5.5" />
    </button>
  );
}

/**
 * Save on a stage. It is equally wide on and off, so nothing moves under the pointer, and below 1200px
 * it is the bookmark alone. A mouse click leaves the focus where it was.
 */
export function StageSave({ save, waiting = false, isAway = false }: SaveButtonProps) {
  const button = useTapBeforeApp(save.keep);
  return (
    <Toggle
      ref={button}
      data-slot={saveSlot}
      aria-label={saveName}
      aria-disabled={waiting}
      pressed={save.isSaved}
      onPressedChange={() => {
        if (!waiting) save.toggle();
      }}
      onMouseDown={keepFocus}
      className={cn(
        "size-11 shrink-0 gap-2 rounded-full bg-card p-0 text-ui-md font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 aria-pressed:bg-card aria-pressed:hover:bg-muted motion-reduce:active:scale-100 snug:w-25.5 snug:justify-start snug:pl-3.5",
        waitingClassName,
        isAway && "invisible",
      )}
    >
      <Bookmark saved={save.isSaved} moves={save.moves} className="size-5" />
      <span className="hidden snug:inline">{save.isSaved ? "Saved" : "Save"}</span>
    </Toggle>
  );
}

/** Save beside the phrase on Home of a desktop: the bookmark alone, with its message right under it. */
export function HomeSave({ save }: Pick<SaveButtonProps, "save">) {
  const button = useTapBeforeApp(save.keep);
  return (
    <div className="relative -mx-2.5 -my-1 flex shrink-0">
      <Toggle
        ref={button}
        data-slot={saveSlot}
        aria-label={saveName}
        title={save.isSaved ? "Saved" : "Save"}
        pressed={save.isSaved}
        onPressedChange={save.toggle}
        onMouseDown={keepFocus}
        className="size-11 shrink-0 rounded-full bg-transparent p-0 text-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 aria-pressed:bg-transparent aria-pressed:hover:bg-muted motion-reduce:active:scale-100"
      >
        <Bookmark saved={save.isSaved} moves={save.moves} className="size-5.5" />
      </Toggle>
      <SaveMessage
        save={save}
        className="absolute top-full left-2.5 -mt-1 bg-background text-ui-sm font-medium whitespace-nowrap"
      />
    </div>
  );
}

/**
 * Shows on the learner's own line, while a reply is the large one, that the phrase is still saved. It is no
 * button, and the row or card around it says "Saved" to a screen reader.
 */
export function SavedMark() {
  return <Bookmark saved className="size-4 text-foreground" />;
}

export interface StageSaveWithMessageProps extends SaveButtonProps {
  /** Whether the window is too low for the message here, so that it stands in another place. */
  isMessageElsewhere?: boolean;
}

/**
 * Save on a stage with its message right under it. The message takes no room, so nothing moves for it. A short one begins
 * under the word Save. A longer one ends under More, beside Save, and begins further left, so it never leaves the window.
 */
export function StageSaveWithMessage({
  isMessageElsewhere = false,
  ...props
}: StageSaveWithMessageProps) {
  return (
    <div className="relative flex shrink-0">
      <StageSave {...props} />
      {!isMessageElsewhere && (
        <SaveMessage
          save={props.save}
          className="absolute top-full right-3.5 pt-0.5 snug:-right-13 snug:min-w-35 grand:-right-17 grand:min-w-39 text-ui-sm font-medium whitespace-nowrap grand:text-ui-md"
        />
      )}
    </div>
  );
}

export interface SaveMessageProps {
  save: PhraseSave;
  className?: string;
}

/** The line about the last tap on Save, which a screen reader reads once. */
export function SaveMessage({ save: { message }, className }: SaveMessageProps) {
  return (
    <span role="status" className={cn("text-foreground", className)}>
      {message !== undefined && (
        <span
          key={message}
          className="block transition-opacity duration-120 ease-settle starting:opacity-0"
        >
          {message}
        </span>
      )}
    </span>
  );
}

const saveName = "Save phrase";

const waitingClassName =
  "aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:active:scale-100 aria-disabled:active:bg-transparent";
