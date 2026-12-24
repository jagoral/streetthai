import { ByWidth } from "../stage/by-width.tsx";
import { AppShell, BodyText } from "./app-shell.tsx";
import { PageNotLoaded } from "./page-problem.tsx";

/** What a desktop says about an error that nothing else explains. */
export const appErrorCopy = {
  title: "Something went wrong",
  message: "Please reload StreetThai to try again.",
} as const;

/**
 * The app's single UI error boundary view: every error a screen does not handle lands here with
 * the same learner-facing copy, whatever its cause. Trying again loads the whole page anew, because
 * what failed may be the app's own files or its database.
 */
export function AppErrorView() {
  return (
    <ByWidth
      phone={<PageNotLoaded onTryAgain={() => window.location.reload()} />}
      desktop={
        <AppShell title={appErrorCopy.title}>
          <BodyText role="alert">{appErrorCopy.message}</BodyText>
        </AppShell>
      }
    />
  );
}
