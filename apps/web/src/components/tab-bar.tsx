import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

/**
 * The floating liquid-glass capsule that links the four root tabs; the current tab is filled
 * (pill, filled icon, semibold label) and every inactive tab stays an outline icon.
 */
export function TabBar() {
  return (
    <nav
      aria-label="Main"
      className="@container fixed right-(--tab-inset-right) bottom-(--tab-bottom) left-(--tab-inset-left) z-40 mx-auto flex min-h-(--tab-bar-h) max-w-105 gap-0.5 rounded-full bg-tab-glass p-1.5 shadow-[inset_0_1px_0_#ffffff,0_0_0_1px_#112d4e0f,0_8px_24px_#112d4e1a,0_1px_3px_#112d4e0f] backdrop-blur-[24px] backdrop-saturate-150 dark:shadow-[inset_0_1px_0_#f9f7f729,inset_0_0_0_1px_#dbe2ef14,0_12px_32px_#040e1b73,0_2px_6px_#040e1b4d]"
    >
      {tabs.map(({ label, to, icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: to === "/" }}
          className="flex min-h-12 min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-0.5 rounded-full text-[0.75rem]/[1.1667] font-medium tracking-[0.01em] text-tab-inactive aria-[current=page]:bg-tab-pill aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
        >
          {({ isActive }) => (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-6 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
              >
                {icon(isActive)}
              </svg>
              <span className="max-w-full truncate px-1 @max-[16.25rem]:sr-only">{label}</span>
            </>
          )}
        </Link>
      ))}
    </nav>
  );
}

const filled = { fill: "currentColor", strokeWidth: 1.5 } as const;

const tabs = [
  {
    label: "Home",
    to: "/",
    icon: (active: boolean): ReactNode => (
      <path
        {...(active ? filled : {})}
        d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"
      />
    ),
  },
  {
    label: "Phrases",
    to: "/phrases",
    icon: (active: boolean): ReactNode => (
      <>
        <rect {...(active ? filled : {})} x="4" y="7" width="16" height="13" rx="2" />
        <path d="M7 4h10" />
      </>
    ),
  },
  {
    label: "Food",
    to: "/food",
    icon: (active: boolean): ReactNode => (
      <>
        <path {...(active ? filled : {})} d="M3 11h18a9 9 0 0 1-18 0z" />
        <path d="M9 3v4M13 2v5M17 4l-3 4" />
      </>
    ),
  },
  {
    label: "Settings",
    to: "/settings",
    icon: (active: boolean): ReactNode =>
      active ? (
        <path
          {...filled}
          strokeWidth={1.2}
          fillRule="evenodd"
          clipRule="evenodd"
          d={`${settingsGear}M15.8 12a3.8 3.8 0 1 0-7.6 0a3.8 3.8 0 1 0 7.6 0z`}
        />
      ) : (
        <>
          <path d={settingsGear} />
          <circle cx="12" cy="12" r="3" />
        </>
      ),
  },
] as const;

const settingsGear =
  "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z";
