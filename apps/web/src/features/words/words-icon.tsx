import { NavGlyph, type NavGlyphProps } from "../../components/nav-items.tsx";

/** The sign of Word Sets: a large and a small letter. */
export function WordsIcon({
  strokeWidth = 2,
  className,
}: Pick<NavGlyphProps, "className" | "strokeWidth">) {
  return (
    <NavGlyph strokeWidth={strokeWidth} {...(className === undefined ? {} : { className })}>
      <path d="M3.9 17.5L8.1 7l4.2 10.5M5.5 14h5.2" />
      <circle cx="17" cy="14.3" r="3.2" />
      <path d="M20.2 11.1V17.5" />
    </NavGlyph>
  );
}
