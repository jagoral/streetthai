import { linkOptions, type LinkProps } from "@tanstack/react-router";
import type { WayBack } from "../../lib/came-from.tsx";
import { where } from "../three-places/where.ts";

/** The menu, with its title. The way back of a dish leads there. */
export const toDishes: WayBack = { name: "Dishes", link: { to: where.dishes } };

/** Leads to a dish. One that opens from another dish keeps the way back of that one. */
export type WayToDish = (slug: string) => LinkProps;

export const wayToDish: WayToDish = (slug) =>
  linkOptions({ to: where.dish, params: { slug }, search: true, state: true });

/** The name under which the app knows the dish that was open last, which takes the focus back in the menu. */
export const lastDish = "last-dish";
