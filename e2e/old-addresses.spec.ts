import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 } });

/** Each kind of address that somebody may have kept from the app of before, where it opens now, and the title there. */
const rows: readonly (readonly [address: string, opens: string, title: string | RegExp])[] = [
  ["/hello?utm_source=mail#line-3", "/?utm_source=mail#line-3", /would like to say hello/],
  ["/earlier", "/", /would like to say hello/],
  ["/polite-word", "/", /would like to say hello/],
  ["/saved?utm_source=mail#x", "/phrases/lines?utm_source=mail&show=saved#x", "Your lines"],
  ["/new?utm_source=mail#x", "/?utm_source=mail#x", /would like to say hello/],
  ["/new/days/told#2026-12-31", "/days/told#2026-12-31", "This day is not here"],
  ["/new/phrases?utm_source=mail", "/phrases?utm_source=mail", "Phrases"],
  ["/new/phrases/hello?set=numbers", "/phrases/hello?set=numbers", "Hello!"],
  ["/new/phrases/places/eat", "/phrases/places/eat", "Eat and drink"],
  ["/new/food/pad-thai", "/food/pad-thai", "Pad Thai"],
  ["/new/topics/greetings", "/topics/greetings", "First words"],
  ["/new/talk", "/talk", "Daily talk"],
  ["/new/start", "/start", "Which soup would you eat?"],
  ["/phrases", "/phrases", "Phrases"],
  ["/phrases/hello?list=topic", "/phrases/hello?list=topic", "Hello!"],
  ["/phrases/hello/replies?set=numbers", "/phrases/hello/replies?set=numbers", "Hello!"],
  ["/phrases/build/can", "/phrases/build/can", "Can"],
  ["/phrases/build/can/replies", "/phrases/build/can#3", "Yes, you can"],
  ["/phrases/words", "/phrases/words", "Words"],
  ["/phrases/words/numbers", "/phrases/words/numbers", "Numbers"],
  ["/topics/greetings", "/topics/greetings", "First words"],
  ["/topics/shopping", "/topics/shopping", "Paying and shopping"],
  ["/food", "/food", "Dishes"],
  ["/food/pad-thai", "/food/pad-thai", "Pad Thai"],
  ["/prices", "/prices", "Which price did you hear?"],
  ["/answers", "/answers", "Listen to answers"],
  ["/sounds", "/sounds", "Tone changes meaning"],
  ["/stall", "/stall", "The seller will say one of these prices."],
  ["/settings", "/settings", "Settings"],
  ["/settings/help", "/settings/help", "Help and legal"],
  ["/privacy", "/privacy", "Privacy Policy"],
  ["/terms", "/terms", "Terms of Service"],
  ["/refund", "/refund", "Refund Policy"],
];
/** The Pass needs the server, which has the last word on a price. */
const onlyWithSignal = [
  ["/plans?phrase=just-looking", "/plans?phrase=just-looking", "Thailand Pass"],
  ["/plans?topic=shopping", "/plans?topic=shopping", "Thailand Pass"],
  ["/plans?set=colours", "/plans?set=colours", "Thailand Pass"],
] as const;

for (const hasSignal of [true, false]) {
  test(`every address of before opens its page ${hasSignal ? "from the server" : "without a signal"}`, async ({
    page,
    context,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(String(error)));
    const open = (address: string) => page.goto(address, { waitUntil: "commit" });
    await open("/");
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await page.waitForLoadState("networkidle");
    if (!hasSignal) await context.setOffline(true);
    for (const [address, opens, title] of hasSignal ? [...rows, ...onlyWithSignal] : rows) {
      await test.step(address, async () => {
        await open("about:blank");
        await open(address);
        await expect(page).toHaveURL(opens);
        await expect(
          page.getByRole("heading", { level: 1, name: title, includeHidden: true }).first(),
        ).toBeAttached();
      });
    }
    expect(problems).toEqual([]);
  });
}

test("the server leads the addresses of before on for now, and never for good or to another site", async ({
  request,
}) => {
  for (const [address, location] of [
    ["/hello?a=1&b=%2F", "/?a=1&b=%2F"],
    ["/earlier", "/"],
    ["/polite-word", "/"],
    ["/saved", "/phrases/lines?show=saved"],
    ["/new", "/"],
    ["/new/phrases/hello?list=saved&from=topic", "/phrases/hello?list=saved&from=topic"],
    ["/new/%5Cexample.com", "/%5Cexample.com"],
    ["/new/%2F%2Fexample.com", "/%2F%2Fexample.com"],
  ]) {
    const answer = await request.get(address ?? "", { maxRedirects: 0 });
    expect([answer.status(), answer.headers()["location"]], address).toEqual([307, location]);
  }
});
