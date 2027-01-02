export interface MoreSignProps {
  className: string;
}

/** Three dots. Their button has the words. */
export function MoreSign({ className }: MoreSignProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
      <circle cx="5.5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="18.5" cy="12" r="2" />
    </svg>
  );
}
