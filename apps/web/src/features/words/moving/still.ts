import { Fragment, isValidElement, type ComponentType, type ReactNode } from "react";
import { partClass, type Acts, type Pose } from "./hobbies/acting.ts";

export interface StillWish {
  /** What its parts do, from the same file as the drawing. */
  readonly acts?: Acts;
  /** The step of the moving picture whose end is shown. */
  readonly step?: 0 | 1 | 2;
  /** Shows nothing but these parts, each with what is in it. */
  readonly only?: readonly string[];
  readonly without?: readonly string[];
}

/** One moment of a moving picture as plain SVG, so an animal is drawn in one place for the whole app. */
export function still(
  Drawing: ComponentType,
  { acts = {}, step = 1, only, without = [] }: StillWish = {},
): string {
  const poses = new Map(
    Object.entries(acts).map(([part, act]) => {
      const keys = [...(step > 0 ? (act[1] ?? []) : []), ...(step > 1 ? (act[2] ?? []) : [])];
      const pose = keys.reduce<Pose>(
        (before, [, change]) => ({ ...before, ...change }),
        act[0] ?? {},
      );
      return [partClass(part), pose] as const;
    }),
  );
  const wanted = only?.map(partClass);
  const unwanted = new Set([...without.map(partClass), "moving-shadow", "cat-asleep"]);

  const write = (node: ReactNode, isShown: boolean): string => {
    if (Array.isArray(node)) return node.map((one: ReactNode) => write(one, isShown)).join("");
    if (!isValidElement<Attributes>(node)) return "";
    const { type, props } = node;
    if (type === Fragment) return write(props.children, isShown);
    if (typeof type === "function") return write(call(type, props), isShown);
    const { children, className, clipPath: _clip, ...own } = props;
    const names = typeof className === "string" ? className.split(" ") : [];
    if (type === "clipPath" || names.some((name) => unwanted.has(name))) return "";
    const isNowShown = isShown || names.some((name) => wanted?.includes(name));
    const pose = names.map((name) => poses.get(name)).find((one) => one !== undefined);
    if (pose?.o === 0) return "";
    const inside = write(children, isNowShown);
    if (!isNowShown && inside === "") return "";
    if (!isNowShown && type !== "g") return "";
    const attributes = Object.entries({ ...own, ...moved(pose, own["transform"]) }).flatMap(
      ([name, value]) =>
        typeof value === "string" || typeof value === "number"
          ? [` ${inKebabCase(name)}="${shorter(`${value}`)}"`]
          : [],
    );
    if (type === "g" && attributes.length === 0) return inside;
    return `<${type}${attributes.join("")}${inside === "" ? "/>" : `>${inside}</${type}>`}`;
  };
  return write(call(Drawing, {}), wanted === undefined);
}

type Attributes = Readonly<Record<string, unknown>> & { readonly children?: ReactNode };

function call(component: unknown, props: Attributes): ReactNode {
  // SAFETY: the drawings are plain functions without hooks, and a class component would throw here.
  return (component as (props: Attributes) => ReactNode)(props);
}

function moved(pose: Pose | undefined, own: unknown) {
  if (pose === undefined) return {};
  const { x = 0, y = 0, r = 0, sx = 1, sy = 1, o = 1 } = pose;
  const transform = [
    ...(typeof own === "string" ? [own] : []),
    ...(x === 0 && y === 0 ? [] : [`translate(${x} ${y})`]),
    ...(r === 0 ? [] : [`rotate(${r})`]),
    ...(sx === 1 && sy === 1 ? [] : [`scale(${sx} ${sy})`]),
  ].join(" ");
  return { ...(transform !== "" && { transform }), ...(o < 1 && { opacity: o }) };
}

function inKebabCase(name: string): string {
  return name === "viewBox" ? name : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function shorter(value: string): string {
  return value.replace(/-?\d*\.\d+/g, (number) => `${Math.round(Number(number) * 10) / 10}`);
}
