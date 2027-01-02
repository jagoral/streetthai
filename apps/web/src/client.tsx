import { StartClient } from "@tanstack/react-start/client";
import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { loadLandingInHtml } from "./features/landing/landing-code.ts";

/**
 * Starts the app in the HTML of the page, once the code of the landing page is there where the HTML shows that one. The wait
 * is out here, because React holds back every press while it waits itself. Without that code the app does not start, and
 * `watch-loading.ts` says what to do.
 */
void loadLandingInHtml(document).then(() => {
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <StartClient />
      </StrictMode>,
    );
  });
});
