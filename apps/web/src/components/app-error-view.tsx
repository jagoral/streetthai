import { AppShell, BodyText } from "./app-shell.tsx";

/** What the app says about an error that nothing else explains. */
export const appErrorCopy = {
  title: "Something went wrong",
  message: "Please reload StreetThai to try again.",
} as const;

/**
 * The app's single UI error boundary view: every error a screen does not handle lands here with
 * the same learner-facing copy, whatever its cause.
 */
export function AppErrorView() {
  return (
    <AppShell title={appErrorCopy.title}>
      <BodyText role="alert">{appErrorCopy.message}</BodyText>
    </AppShell>
  );
}
