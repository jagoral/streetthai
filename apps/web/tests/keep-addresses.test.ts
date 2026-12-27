import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { withAddressesKept } from "../src/keep-addresses.ts";
import { supportEmail } from "../src/legal/seller.ts";
import { asCloudflareWrites } from "./as-cloudflare-writes.ts";

const page = `<html><head></head><body class="a"><p>Email <a href="mailto:${supportEmail}">${supportEmail}</a> or ${supportEmail}.</p></body></html>`;

test("Cloudflare takes the addresses out of a page without the comments", () => {
  const written = asCloudflareWrites(page);
  expect(written).not.toContain(supportEmail);
  expect(written.match(/\[email&#160;protected\]/g)).toHaveLength(2);
  expect(written).toContain("email-decode.min.js");
});

test("Cloudflare leaves a page with the comments as it is, and its words are the same", () => {
  const kept = withAddressesKept(page, "terms");
  expect(asCloudflareWrites(kept)).toBe(kept);
  expect(kept.replaceAll(/<!--\/?email_off-->/g, "")).toBe(page);
});

test("the build stops at a page without a body", () => {
  expect(() => withAddressesKept(`<p>${supportEmail}</p>`, "terms")).toThrow("terms has an email");
});

describe("in the built app", () => {
  const publicDir = join(import.meta.dirname, "../.output/public");
  const pages = readdirSync(publicDir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".html"))
    .map((file) => ({ file, html: readFileSync(join(publicDir, file), "utf8") }));

  test("no page is changed by Cloudflare, so everybody can read and tap an address before the app runs", () => {
    expect(pages.length).toBeGreaterThan(100);
    const changed = pages.filter(({ html }) => asCloudflareWrites(html) !== html);
    expect(changed.map(({ file }) => file)).toEqual([]);
  });

  test.each(["terms", "privacy", "refund", "settings/help"])(
    "%s has the address as a link",
    (name) => {
      const html = pages.find(({ file }) => file === `${name}/index.html`)?.html;
      expect(html).toContain(`href="mailto:${supportEmail}"`);
    },
  );
});
