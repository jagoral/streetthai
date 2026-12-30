export type PathPoint = readonly [at: number, value: number];

export function smoothPath(points: readonly PathPoint[]): (at: number) => number {
  const slopes = points.slice(1).map(([at, value], index) => {
    const [before, last] = points[index] ?? [at - 1, value];
    return (value - last) / (at - before);
  });
  const bends = points.map((_, index) => {
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    return 2 / (1 / before + 1 / after);
  });
  const first = points[0] ?? [0, 0];
  const last = points.at(-1) ?? first;
  return (at) => {
    if (at <= first[0]) return first[1];
    if (at >= last[0]) return last[1];
    const next = points.findIndex(([place]) => place >= at);
    const [from, start] = points[next - 1] ?? first;
    const [to, end] = points[next] ?? last;
    const width = to - from;
    const share = (at - from) / width;
    const square = share * share;
    const cube = square * share;
    return (
      start * (2 * cube - 3 * square + 1) +
      width * (bends[next - 1] ?? 0) * (cube - 2 * square + share) +
      end * (3 * square - 2 * cube) +
      width * (bends[next] ?? 0) * (cube - square)
    );
  };
}
