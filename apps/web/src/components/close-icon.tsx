export interface CloseIconProps {
  className: string;
}

/** The decorative cross of a close button or link, which carries the name itself. */
export function CloseIcon({ className }: CloseIconProps) {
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
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
