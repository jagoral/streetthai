import { designTokensCss } from "@streetthai/ui";
import type { Plugin } from "vite";

/**
 * Adds the design tokens to `styles.css`, which every page loads before it paints. In the HTML they would
 * be stored on the phone once for each page.
 */
export function tokensInStylesheet(): Plugin {
  return {
    name: "streetthai:tokens-in-stylesheet",
    enforce: "pre",
    transform: {
      filter: { id: /\/src\/styles\.css(?:\?(?!.*\b(?:url|raw)\b).*)?$/ },
      handler: (css) => ({ code: `${css}\n${designTokensCss}\n`, map: null }),
    },
  };
}
