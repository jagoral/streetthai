/** Three sounds in a row did not come. */
export function SoundMissing() {
  return (
    <p role="status" className="pt-3 text-ui-note text-balance">
      The sounds of this talk are missing. They load when you are online.
    </p>
  );
}
