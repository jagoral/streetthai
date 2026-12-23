export interface WarningIconProps {
  className: string;
}

/** The decorative triangle beside something the learner must act on. */
export function WarningIcon({ className }: WarningIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4l9 16H3zM12 10v4M12 17h.01" />
    </svg>
  );
}
