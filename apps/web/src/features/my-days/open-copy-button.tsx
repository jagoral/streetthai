import { useRef } from "react";
import type { OpenedCopy } from "../days/diary.ts";
import { openCopyName } from "./days-words.ts";
import { useMyDays } from "./my-days.ts";

export interface OpenCopyButtonProps {
  className: string;
  /** The days of the file are in the diary now. */
  onOpened?: () => void;
}

/** Reads a file of "Keep a copy" into the diary. The bar says what came of it. */
export function OpenCopyButton({ className, onOpened }: OpenCopyButtonProps) {
  const { diary, news } = useMyDays();
  const field = useRef<HTMLInputElement>(null);

  async function open(file: File | undefined) {
    if (file === undefined) return;
    const text = await file.text().catch(() => "");
    const opened = diary.openCopy(text);
    news.tell({ words: wordsOf(opened) });
    if (opened.isOpen) onOpened?.();
  }

  return (
    <>
      <button type="button" onClick={() => field.current?.click()} className={className}>
        {openCopyName}
      </button>
      <input
        ref={field}
        type="file"
        accept=".html,text/html"
        aria-label={openCopyName}
        hidden
        onChange={({ currentTarget }) => {
          void open(currentTarget.files?.[0]);
          currentTarget.value = "";
        }}
      />
    </>
  );
}

function wordsOf(opened: OpenedCopy): string {
  if (opened.isOpen) return `${opened.days} ${opened.days === 1 ? "day is" : "days are"} back.`;
  return opened.why === "no-copy"
    ? "This is no copy of My days."
    : "There is no room for these days here. Nothing has changed.";
}
