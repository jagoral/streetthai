import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { CloseIcon } from "../../components/close-icon.tsx";
import { NavGlyph } from "../../components/nav-items.tsx";
import { cn } from "../../lib/utils.ts";

export interface WordFieldProps {
  /** What one can find in it. */
  name?: string;
  text: string;
  onChange: (text: string) => void;
  /** Hears a key that the field has no use for. */
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  /** Hears Enter. */
  onEnter: (field: HTMLInputElement) => void;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The field over the list of Word Sets. The results come while the Learner types. Escape clears it. Letters
 * that were typed on a slow page before the app had started stay.
 */
export function WordField({ name, text, onChange, onKeyDown, onEnter, ref }: WordFieldProps) {
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const [typed] = useState(() => typedBefore(id));
  const early = useRef(typed);
  useLayoutEffect(() => {
    if (early.current !== "") onChange(early.current);
    early.current = "";
  }, [onChange]);
  return (
    <div ref={ref} role="search" className="@container relative flex items-center">
      <NavGlyph
        strokeWidth={2}
        className="pointer-events-none absolute left-4 size-5.5 text-muted-foreground @max-[264px]:hidden"
      >
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4 4" />
      </NavGlyph>
      <input
        ref={field}
        id={id}
        type="search"
        aria-label={name ?? fieldName}
        placeholder={name ?? "Word, phrase or dish"}
        enterKeyHint="search"
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        value={text}
        onChange={({ target }) => onChange(target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape" && text !== "") {
            event.preventDefault();
            onChange("");
          } else if (event.key === "Enter") {
            event.preventDefault();
            onEnter(event.currentTarget);
          } else onKeyDown?.(event);
        }}
        className={cn(
          text === "" ? "pr-4 @max-[264px]:pr-1" : "pr-12",
          "min-h-12 w-full appearance-none rounded-full bg-card pl-12.5 @max-[264px]:pl-4 text-ui-lead text-card-foreground shadow-[inset_0_0_0_1px_var(--input)] outline-hidden transition-shadow duration-120 placeholder:text-muted-foreground focus:shadow-[inset_0_0_0_2px_var(--foreground)] forced-colors:border [&::-webkit-search-cancel-button]:hidden",
        )}
      />
      {text !== "" && (
        <button
          type="button"
          aria-label="Clear"
          onClick={() => {
            onChange("");
            field.current?.focus();
          }}
          className="absolute right-0.5 flex size-11 items-center justify-center rounded-full text-muted-foreground touch-control active:bg-muted"
        >
          <CloseIcon className="size-4.5" />
        </button>
      )}
    </div>
  );
}

const fieldName = "Find a word, phrase or dish";

/** A word that plays leaves the focus where it was, and the keyboard would hide half of the words. */
export function putKeyboardAway(): void {
  const { activeElement } = document;
  if (activeElement instanceof HTMLInputElement) activeElement.blur();
}

/** What stands in the field of the page from the server, before the app takes it over. */
function typedBefore(id: string): string {
  if (typeof document === "undefined") return "";
  const field = document.getElementById(id);
  return field instanceof HTMLInputElement ? field.value : "";
}
