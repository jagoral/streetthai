interface UnbrokenProps {
  readonly text: string;
}

/** Text in which a word with a hyphen, such as "Wi-Fi", stays on one row. */
export function Unbroken({ text }: UnbrokenProps) {
  return text.split(/(\w+-\w+)/).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <span key={index} className="unbroken">
        {part}
      </span>
    ),
  );
}
