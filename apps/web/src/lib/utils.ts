import { designTokens } from "@streetthai/ui";
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * The shadcn/ui class helper: joins conditional classes and lets later Tailwind classes win. It
 * knows the design-token font sizes (`text-ui-sm`, `text-sound-lg`, ...), so a size class never
 * displaces a `text-*` colour class.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: Object.keys(designTokens.light.text).map((name) =>
        name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
      ),
    },
  },
});
