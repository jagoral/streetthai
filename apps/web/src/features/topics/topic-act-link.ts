import { linkOptions } from "@tanstack/react-router";
import { carryChange } from "../../lib/screen-change.ts";
import type { TopicAct } from "./topic-act.ts";

/** Where the button of an open Topic leads. */
export function linkOf({
  leadsTo,
  phrase,
  chosen,
}: Pick<TopicAct, "leadsTo" | "phrase" | "chosen">) {
  if (leadsTo === "learn") return linkOptions({ to: "/", state: { chosen } });
  return linkOptions({
    to: "/phrases/$id",
    params: { id: phrase.id },
    viewTransition: carryChange,
  });
}

/** The look of that button. It is quiet, because a Topic is there to look something up. */
export const quietActClassName = "bg-card text-card-foreground";
