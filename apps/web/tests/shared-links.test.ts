import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { countOffer } from "../src/features/paywall/offer.ts";
import { sharedLinks, withSharedLink } from "../src/shared-links.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const links = sharedLinks(catalog);

test("the landing page, Food and every Topic have a title and one or two whole sentences", () => {
  expect(links.map(({ route }) => route)).toEqual([
    "/",
    "/food",
    ...catalog.topics.map(({ id }) => `/topics/${id}`),
  ]);
  for (const { title, text } of links) {
    expect(title).not.toBe("");
    expect(text).toMatch(/^[A-Z].*\.$/);
    expect(text.length).toBeLessThan(120);
  }
});

test("the number of free phrases is the one of the Paywall", () => {
  const { free } = countOffer(catalog);
  expect(links[0]?.text).toBe(
    `Listen to short phrases and repeat them. The first ${free.phrases} are free.`,
  );
});

test("the tags stand at the end of the head, whole, with the picture at a whole address", () => {
  const link = { route: "/x", title: 'A "b" & <c>', text: "You can say it." };
  const html = "<html><head><title>x</title></head><body>a</body></html>";
  const page = withSharedLink(html, link, "user-testing");
  expect(page).toContain('content="A &quot;b&quot; &amp; &lt;c> · StreetThai"/>');
  expect(page).toContain('<meta property="og:description" content="You can say it."/>');
  expect(page).toContain('content="https://staging.streetthai.app/share-picture.png"');
  expect(page.replace(/<meta [^>]*"[^"]*"\/>/g, "")).toBe(html);
  expect(withSharedLink(html, link, "live")).toContain(
    'content="https://streetthai.app/share-picture.png"',
  );
  expect(() => withSharedLink("<p>", link, "live")).toThrow("/x");
});
