// A drawing whose parts the page moves (apps/web/src/features/acts/parts-scene.ts), with each part where the scene has it.

// the drawing with its parts where the scene has them: at its begin, or at a moment of it, when nothing moves it any more
export function posed(scene, drawing, stopsAt) {
  for (let left = stopsAt ?? 0; left > 0; left -= 50) scene.advance(50);
  const parts = scene.parts();
  const placed = drawing.replaceAll(
    /<(\w+)([^>]*?) data-part="([^"]+)"/g,
    (_, tag, before, part) => {
      const { transform, seen = 1 } = parts.get(part) ?? {};
      const name = stopsAt === undefined ? ` data-part="${part}"` : "";
      const moved = transform === undefined ? "" : ` transform="${short(transform)}"`;
      const shown = seen === 1 ? "" : ` opacity="${short(String(seen))}"`;
      return `<${tag}${before.replace(/ opacity="[^"]*"/, "")}${name}${moved}${shown}`;
    },
  );
  return stopsAt === undefined ? placed : placed.replaceAll(hidden, "");
}
const hidden = /<(\w+)[^>]* opacity="0"[^>]*(?:\/>|>(?:<(?!g)[^>]*\/>)*<\/\1>)/g;
const short = (text) =>
  text.replaceAll(/-?\d+\.\d+/g, (number) => `${Number(Number(number).toPrecision(3))}`);
