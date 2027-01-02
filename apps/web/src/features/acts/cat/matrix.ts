/** As in `matrix()` of SVG. */
export type Matrix = readonly [a: number, b: number, c: number, d: number, x: number, y: number];

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Stretched, then turned by so many degrees to the right, and laid on this point. */
export function turned({ x, y }: Point, degrees: number, wide: number, tall: number): Matrix {
  const turn = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [wide * cos, wide * sin, -tall * sin, tall * cos, x, y];
}

export function placed(point: Point, wide = 1, tall = 1): Matrix {
  return turned(point, 0, wide, tall);
}

export function asText(matrix: Matrix): string {
  return `matrix(${matrix.map((one) => one.toFixed(3)).join(" ")})`;
}
