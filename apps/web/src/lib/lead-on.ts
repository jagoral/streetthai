import { redirect, type ParsedLocation } from "@tanstack/react-router";

/**
 * Leads an address of before on to where its page is now, with everything behind `?` and `#`. The answer is a 307, because
 * a browser keeps a permanent redirect for good, and then no later version could give the address to another page.
 */
export function leadOn(
  { searchStr, hash }: Pick<ParsedLocation, "searchStr" | "hash">,
  path: string,
  added?: Readonly<Record<string, string>>,
): never {
  const search = added === undefined ? searchStr : withAdded(searchStr, added);
  throw redirect({ href: `${path}${search}${hash && `#${hash}`}`, statusCode: 307, replace: true });
}

function withAdded(searchStr: string, added: Readonly<Record<string, string>>): string {
  const search = new URLSearchParams(searchStr);
  for (const [name, value] of Object.entries(added)) search.set(name, value);
  return `?${search}`;
}
