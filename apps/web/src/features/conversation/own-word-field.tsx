import { useEffect, useRef } from "react";
import { cn } from "../../lib/utils.ts";
import { noteId } from "./conversation-copy.ts";

export interface OwnWordProps {
  /** What the Learner wrote before, or empty text. */
  written: string;
  onDone: (text: string) => void;
  onCancel: () => void;
}

export interface OwnWordFieldProps extends OwnWordProps {
  of: "name" | "country";
}

/** The Learner may write their name or country. It stays on the device, and an empty one is as good as any. */
export function OwnWordField({ of, written, onDone, onCancel }: OwnWordFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);
  return (
    <form
      id={formId}
      className="relative z-2 w-full pt-5.5 text-left"
      onSubmit={(event) => {
        event.preventDefault();
        onDone(input.current?.value ?? "");
      }}
    >
      <label className="block">
        <span className="block pb-2 text-ui-note text-muted-foreground">
          {of === "name" ? "Your first name or nickname" : "Your country, in English"}
        </span>
        <input
          ref={input}
          aria-describedby={noteId}
          dir="auto"
          autoComplete={of === "name" ? "given-name" : "country-name"}
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={100}
          defaultValue={written}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            onCancel();
          }}
          className="min-h-15 w-full min-w-0 rounded-[20px] border-[1.5px] border-input bg-card px-4.5 text-[24px] leading-8 font-medium text-foreground lg:text-[1.5rem]"
        />
      </label>
    </form>
  );
}

export interface OwnWordButtonsProps extends OwnWordProps {
  isWide: boolean;
}

/** They stand in the place of the player while the word is written. */
export function OwnWordButtons({ written, isWide, onDone, onCancel }: OwnWordButtonsProps) {
  return (
    <div
      className={cn(
        "relative z-2 flex min-h-30 shrink-0 flex-wrap items-center gap-3 py-3",
        isWide && "mx-auto w-full max-w-94",
      )}
    >
      <button
        type="button"
        onClick={() => (written === "" ? onCancel() : onDone(""))}
        className={cn(pillClassName, "bg-secondary text-foreground")}
      >
        {written === "" ? "Cancel" : "Remove"}
      </button>
      <button
        type="submit"
        form={formId}
        className={cn(pillClassName, "bg-primary text-primary-foreground")}
      >
        Done
      </button>
    </div>
  );
}

const formId = "conversation-own-word";
const pillClassName =
  "min-h-15 min-w-fit flex-1 touch-control rounded-4xl px-3 py-2 text-ui-lead-lg font-medium transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100";
