export function startingLarge(text: string): string {
  return `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;
}

export function startingSmall(text: string): string {
  return `${text.slice(0, 1).toLowerCase()}${text.slice(1)}`;
}
