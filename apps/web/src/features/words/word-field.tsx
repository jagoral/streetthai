import { useRef, type KeyboardEvent, type Ref } from "react";
import { CloseIcon } from "../../components/close-icon.tsx";
import { NavGlyph } from "../../components/nav-items.tsx";

export interface WordFieldProps {
  text: string;
  onChange: (text: string) => void;
  /** Hears a key that the field has no use for. */
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  /** Hears Enter. */
  onEnter: (field: HTMLInputElement) => void;
  ref?: Ref<HTMLDivElement>;
}

/** The field over the list of Word Sets. The results come while the Learner types. Escape clears it. */
export function WordField({ text, onChange, onKeyDown, onEnter, ref }: WordFieldProps) {
  const field = useRef<HTMLInputElement>(null);
  return (
    <div ref={ref} role="search" className="relative flex items-center">
      <NavGlyph
        strokeWidth={2}
        className="pointer-events-none absolute left-4 size-5.5 text-muted-foreground"
      >
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4 4" />
      </NavGlyph>
      <input
        ref={field}
        type="search"
        aria-label={fieldName}
        placeholder={fieldName}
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
        className="min-h-12 w-full appearance-none rounded-full bg-card pr-12 pl-12.5 text-ui-lead text-card-foreground shadow-[inset_0_0_0_1px_var(--input)] outline-hidden transition-shadow duration-120 placeholder:text-muted-foreground focus:shadow-[inset_0_0_0_2px_var(--foreground)] forced-colors:border [&::-webkit-search-cancel-button]:hidden"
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

const fieldName = "Find a word";
