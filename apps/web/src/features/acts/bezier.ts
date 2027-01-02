/** `cubic-bezier()` of CSS: how far a movement is at this share of its time, solved by halving. */
export function bezier(x1: number, y1: number, x2: number, y2: number): (share: number) => number {
  return (share) => {
    let [from, to] = [0, 1];
    for (let i = 0; i < 20; i += 1) {
      const time = (from + to) / 2;
      if (along(x1, x2, time) < share) from = time;
      else to = time;
    }
    return along(y1, y2, from);
  };
}

function along(one: number, two: number, time: number): number {
  return 3 * one * time * (1 - time) ** 2 + 3 * two * time ** 2 * (1 - time) + time ** 3;
}
