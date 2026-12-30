export class FilmError extends Error {
  constructor(missing: string) {
    super(`The film of the first page lacks ${missing}.`);
    this.name = "FilmError";
  }
}

export function needed<Value>(value: Value | null | undefined, name: string): Value {
  if (value === null || value === undefined) throw new FilmError(name);
  return value;
}

export function find<Found extends Element = SVGElement>(
  root: ParentNode,
  selector: string,
): Found {
  return needed(root.querySelector<Found>(selector), selector);
}

export function findAll<Found extends Element = SVGElement>(
  root: ParentNode,
  selector: string,
): readonly Found[] {
  return [...root.querySelectorAll<Found>(selector)];
}

export function copiesOf<Found extends Element = SVGElement>(
  root: ParentNode,
  name: string,
): readonly Found[] {
  return findAll<Found>(root, `[data-id="street-${name}"]`);
}
