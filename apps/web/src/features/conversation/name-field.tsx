import { useEffect, useRef } from "react";
import { cn } from "../../lib/utils.ts";
import { noteId } from "./conversation-copy.ts";

export interface NameFieldProps {
  name: string;
  onDone: (name: string) => void;
  onCancel: () => void;
}

/** The Learner may write their name. It stays on the device, and an empty one is as good as any. */
export function NameField({ name, onDone, onCancel }: NameFieldProps) {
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
          Your first name or nickname
        </span>
        <input
          ref={input}
          aria-describedby={noteId}
          dir="auto"
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={100}
          defaultValue={name}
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

export interface NameButtonsProps extends NameFieldProps {
  isWide: boolean;
}

/** They stand in the place of the player while the name is written. */
export function NameButtons({ name, isWide, onDone, onCancel }: NameButtonsProps) {
  return (
    <div
      className={cn(
        "relative z-2 flex min-h-30 shrink-0 flex-wrap items-center gap-3 py-3",
        isWide && "mx-auto w-full max-w-94",
      )}
    >
      <button
        type="button"
        onClick={() => (name === "" ? onCancel() : onDone(""))}
        className={cn(pillClassName, "bg-secondary text-foreground")}
      >
        {name === "" ? "Cancel" : "Remove"}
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

const formId = "conversation-name";
const pillClassName =
  "min-h-15 min-w-fit flex-1 touch-control rounded-4xl px-3 py-2 text-ui-lead-lg font-medium transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100";
