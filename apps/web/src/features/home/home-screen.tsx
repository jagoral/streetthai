import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";

/**
 * The Home tab: the app name with a Works offline label, a static greeting, and one soft card of
 * rows that open the thin-slice flows. No Review, hands-free, days left or time of day (ch.07 §1B).
 */
export function HomeScreen() {
  return (
    <main className="min-h-dvh bg-background p-safe-8 text-foreground group-data-learner-shell/shell:pb-(--tab-clear) group-data-learner-shell/shell:lg:mx-auto group-data-learner-shell/shell:lg:max-w-160">
      <header className="-mx-2 flex min-h-13 items-center justify-between gap-3 pl-2">
        <h1 className="text-ui-md font-medium">StreetThai</h1>
        <p className="flex min-h-11 items-center gap-1.5 px-2 text-ui-xs font-medium text-muted-foreground">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9.5" />
            <path d="M8 12.5l2.7 2.7L16.2 9.5" />
          </svg>
          Works offline
        </p>
      </header>
      <p className="mt-6 mb-8 text-ui-lg text-foreground">Hello</p>
      <ul className="flex flex-col rounded-3xl bg-card py-1 text-card-foreground">
        {actions.map(({ label, to, icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex min-h-14 items-center gap-3 rounded-3xl pr-4 pl-6 wrap-anywhere"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icon}
              </svg>
              <span className="min-w-0 flex-1 py-2.5 text-ui-md font-medium">{label}</span>
              <span className="flex w-6 shrink-0 justify-center text-muted-foreground">
                <Chevron direction="forward" className="size-4.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

interface HomeAction {
  readonly label: string;
  readonly to: string;
  readonly icon: ReactNode;
}

const actions = [
  {
    label: "Phrases",
    to: "/phrases",
    icon: (
      <>
        <rect x="4" y="7" width="16" height="13" rx="2" />
        <path d="M7 4h10" />
      </>
    ),
  },
  {
    label: "Order street food",
    to: "/food",
    icon: (
      <>
        <path d="M3 11h18a9 9 0 0 1-18 0z" />
        <path d="M9 3v4M13 2v5M17 4l-3 4" />
      </>
    ),
  },
  {
    label: "Practise prices",
    to: "/prices",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path strokeWidth={1.8} d="M12 5.5v13M9.5 8h3.5a2 2 0 0 1 0 4H9.5h4a2 2 0 0 1 0 4H9.5z" />
      </>
    ),
  },
] as const satisfies readonly HomeAction[];
