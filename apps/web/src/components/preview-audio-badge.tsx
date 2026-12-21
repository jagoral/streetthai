/**
 * The neutral `[Preview Audio]` chip shown next to Play while the clip is a machine-voiced
 * Preview Audio clip rather than a studio recording.
 */
export function PreviewAudioBadge() {
  return (
    <span
      data-slot="preview-audio-badge"
      className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border border-border bg-muted py-1 pr-3 pl-2.5 text-ui-xs font-medium text-muted-foreground"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5.5M12 7.75v.01" />
      </svg>
      Preview Audio
    </span>
  );
}
