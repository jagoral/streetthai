export interface TimeInZone {
  /** For example "Sunday 3 January". */
  readonly day: string;
  /** For example "18:45 (Bangkok time)". */
  readonly hour: string;
}

/** The day and the hour as the Learner's clock showed them. An unknown time zone falls back to UTC. */
export function formatInTimeZone(at: Date, timeZone: string | null): TimeInZone {
  const zone = timeZone !== null && isTimeZone(timeZone) ? timeZone : "UTC";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((found) => found.type === type)?.value ?? "";
  const place = zone.split("/").at(-1)?.replaceAll("_", " ") ?? zone;
  return {
    day: `${part("weekday")} ${part("day")} ${part("month")}`,
    hour: `${part("hour")}:${part("minute")} (${place} time)`,
  };
}

export function isTimeZone(timeZone: string): boolean {
  try {
    return Intl.DateTimeFormat("en-GB", { timeZone }).resolvedOptions().timeZone !== "";
  } catch {
    return false;
  }
}
