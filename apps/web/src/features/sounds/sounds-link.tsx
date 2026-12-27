import { Link, useRouteContext } from "@tanstack/react-router";
import type { MouseEventHandler, ReactNode, Ref } from "react";
import { createFocusReturn, useOpener, type Opener } from "../../lib/focus-return.ts";

/** What every way in to the Sound Spelling intro is called. */
export const soundsTitle = "How to read the sounds";

export interface SoundsLinkProps {
  /** Names the link, so that it takes the focus back when the intro closes. */
  name: string;
  /** What a screen reader says, when the words on the link do not say where it leads. */
  label?: string;
  /** Whether it opens at the screen of the vowel letters that English does not have. */
  toVowels?: boolean;
  className: string;
  children: ReactNode;
}

/** A way in to the Sound Spelling intro. It shows nothing while a clip of the intro is missing. */
export function SoundsLink({ name, label, toVowels, className, children }: SoundsLinkProps) {
  const opener = useSoundsOpener(name);
  return (
    opener && (
      <OpensSounds
        {...opener}
        {...(label === undefined ? {} : { label })}
        {...(toVowels === undefined ? {} : { toVowels })}
        className={className}
        children={children}
      />
    )
  );
}

export interface OpensSoundsProps {
  ref?: Ref<HTMLAnchorElement>;
  onClick: MouseEventHandler;
  label?: string;
  toVowels?: boolean;
  className: string;
  children: ReactNode;
}

/** The link itself, for a control that gives the focus to something else on the way back. */
export function OpensSounds({
  ref,
  onClick,
  label,
  toVowels = false,
  className,
  children,
}: OpensSoundsProps) {
  return (
    <Link
      ref={ref}
      to="/sounds"
      {...(toVowels && {
        hash: vowelsAddress,
        state: { skipsScreens: true },
        hashScrollIntoView: false,
      })}
      onClick={onClick}
      aria-label={label}
      className={className}
    >
      {children}
    </Link>
  );
}

/** What a control needs to open the intro and take the focus back. `undefined` while there is no intro. */
export function useSoundsOpener(name: string): Opener | undefined {
  const { content, focusReturn = noReturn } = useRouteContext({ strict: false });
  const opener = useOpener(focusReturn, name);
  return content?.hasSoundIntro === true ? opener : undefined;
}

/** The screen of the new vowel letters in the address, which counts from 1. */
const vowelsAddress = "4";
const noReturn = createFocusReturn();
