export interface LockIconProps {
  className: string;
}

/** The decorative padlock of a phrase that needs the Thailand Pass. */
export function LockIcon({ className }: LockIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
    >
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="2.25" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </svg>
  );
}
