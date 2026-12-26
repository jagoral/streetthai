/** The place of a dish on the page. */
export interface DishBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The index of the box that an arrow key leads to from `from`, or `undefined` at the edge of the menu. The
 * plates have different sizes, so the nearest one in the direction of the arrow counts. Left and Right stay
 * beside the box that they start from, and Up and Down leave everything beside it.
 */
export function nearestDish(
  boxes: readonly DishBox[],
  from: number,
  key: string,
): number | undefined {
  const [right, down] = directions.get(key) ?? [0, 0];
  const start = boxes[from];
  if (start === undefined || (right === 0 && down === 0)) return undefined;
  const here = centreOf(start);
  let nearest: number | undefined;
  let shortest = Number.POSITIVE_INFINITY;
  for (const [index, box] of boxes.entries()) {
    const there = centreOf(box);
    const [x, y] = [there.x - here.x, there.y - here.y];
    const along = x * right + y * down;
    const aside = Math.abs(right === 0 ? x : y);
    if (index === from || along < leastStep || isBeside(box, start) !== (right !== 0)) continue;
    const distance = along + aside * (right === 0 ? 2 : 5);
    if (distance >= shortest) continue;
    [nearest, shortest] = [index, distance];
  }
  return nearest;
}

const directions: ReadonlyMap<string, readonly [number, number]> = new Map([
  ["ArrowRight", [1, 0]],
  ["ArrowLeft", [-1, 0]],
  ["ArrowDown", [0, 1]],
  ["ArrowUp", [0, -1]],
]);

const leastStep = 20;

function isBeside(box: DishBox, start: DishBox): boolean {
  return box.top < start.top + start.height && start.top < box.top + box.height;
}

function centreOf({ left, top, width, height }: DishBox) {
  return { x: left + width / 2, y: top + Math.min(height, width) / 2 };
}
