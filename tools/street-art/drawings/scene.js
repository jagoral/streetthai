// How a group of scenes becomes a file: each scene is a function of the colours of one theme, 164 x 112, and goes on outside of that.
import { E, inTheme, inksOf, place } from "./one-hand.js";

export const group = (scenes) => ({
  names: Object.keys(scenes),
  draw: ({ name, theme }) => svg(theme, scenes[name]),
});

/** One drawing in the box of a scene. */
export const svg = (theme, drawing) =>
  `<svg viewBox="0 0 164 112" overflow="visible">${inTheme(theme, drawing(inksOf(theme)))}</svg>`;

/** Wall, ground, and the flat shadow under each thing: the middle of its foot and half its width. */
export const room = (tone, floor, ...shadows) =>
  place(tone, floor) + shadows.map(([x, y, rx]) => E(tone[2], x, y, rx, 2.6)).join("");
