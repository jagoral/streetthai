export interface ChosenNoteProps {
  text: string;
}

/** Says over the steps of today that another Topic was chosen, and where the one before waits. */
export function ChosenNote({ text }: ChosenNoteProps) {
  return (
    <p role="status" className="shrink-0 pt-1 pb-1 text-ui-md font-medium text-pretty">
      {text}
    </p>
  );
}
