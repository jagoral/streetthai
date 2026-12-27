export type BiggerWay = "row" | "stage";

/** Which of the two tries the address asks for: `?bigger=row` or `?bigger=stage`. */
export function biggerWay(): BiggerWay | undefined {
  if (typeof window === "undefined") return undefined;
  const opened = performance.getEntriesByType("navigation")[0]?.name ?? window.location.href;
  const way = new URL(opened).searchParams.get("bigger");
  return way === "row" || way === "stage" ? way : undefined;
}
