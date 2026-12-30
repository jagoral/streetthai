export function shape(path: string, fill: string, more = ""): string {
  return `<path d="${path}" fill="${fill}" ${more}/>`;
}

export function stroke(path: string, colour: string, width: number, more = ""): string {
  return `<path d="${path}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly round?: number;
}

export function box(place: Box, fill: string, more = ""): string {
  const { x, y, width, height, round = 0 } = place;
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" rx="${round}" ${more}/>`;
}

export function dot(x: number, y: number, radius: number, fill: string, more = ""): string {
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" ${more}/>`;
}

export interface Oval {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly high: number;
}

export function oval({ x, y, wide, high }: Oval, fill: string, more = ""): string {
  return `<ellipse cx="${x}" cy="${y}" rx="${wide}" ry="${high}" fill="${fill}" ${more}/>`;
}

export function moved(transform: string, inner: string, more = ""): string {
  return `<g transform="${transform}" ${more}>${inner}</g>`;
}

export function named(id: string, inner: string, more = ""): string {
  return `<g id="street-${id}" ${more}>${inner}</g>`;
}

export function textAt(x: number, y: number, size: number, text: string, more = ""): string {
  return `<text x="${x}" y="${y}" font-size="${size}" ${more}>${escaped(text)}</text>`;
}

export function tinted(markup: string, share = 1): string {
  const amount = share === 1 ? "var(--n)" : `calc(var(--n)*${share})`;
  const inInk = markup.replaceAll(
    /(fill|stroke)="(#[0-9a-f]{6}|var\([^)]+\))"/g,
    (_, where, colour) => `${where}="color-mix(in srgb, ${colour}, var(--ink) ${amount})"`,
  );
  return `<g class="in-ink">${inInk}</g>`;
}

export function insideOf(file: string): string {
  return file.slice(file.indexOf(">") + 1, file.lastIndexOf("</svg>"));
}

export function escaped(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
}
