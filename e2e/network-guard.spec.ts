import { expect, guardNetwork, test } from "./network-guard.ts";

test("a request to a non-localhost origin is aborted and fails the guard", async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const guard = await guardNetwork(context);
    const page = await context.newPage();

    const outcome = await page.evaluate(() =>
      fetch("https://example.com/").then(
        () => "reached",
        () => "aborted",
      ),
    );

    expect(outcome).toBe("aborted");
    expect(guard.blockedOrigins()).toEqual(["https://example.com"]);
    expect(() => guard.assertNoBlockedRequests()).toThrow(
      "Blocked request to non-localhost origin https://example.com",
    );
  } finally {
    await context.close();
  }
});

test("a request to localhost passes the guard", async ({ page, networkGuard }) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  expect(networkGuard.blockedOrigins()).toEqual([]);
});

test("no page plays a sound that somebody at the computer hears", async ({ page }) => {
  await page.goto("/");
  const heard = await page.evaluate(async () => {
    const clip = new Audio(
      "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=",
    );
    clip.play().catch(() => {});
    const air = new OfflineAudioContext(1, 800, 8000);
    const tone = new OscillatorNode(air);
    tone.connect(new GainNode(air)).connect(air.destination);
    tone.connect(air.destination);
    tone.start();
    const samples = (await air.startRendering()).getChannelData(0);
    return { clip: clip.volume, loudest: Math.max(...samples.map(Math.abs)) };
  });

  expect(heard).toEqual({ clip: 0, loudest: 0 });
});
