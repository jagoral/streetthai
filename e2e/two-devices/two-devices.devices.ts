import { expect, test, type Browser } from "@playwright/test";
import { Device } from "./device.ts";

test.afterEach(() => Device.closeAll());

/** Two devices that somebody signs in on. */
const open = (browser: Browser) =>
  Promise.all([Device.open(browser, "phone"), Device.open(browser, "laptop")]);

/** Each test and each run has people of its own, because they share a database. */
const emailOf = (person: string) => {
  const { project, testId } = test.info();
  return `${person}-${project.name}-${testId}-${new URL(project.use.baseURL ?? "").port}@example.com`;
};

test("what was learned before the sign-in and after it is on both devices", async ({ browser }) => {
  const [phone, laptop] = await open(browser);
  await phone.save("hello");
  await phone.save("how-much");
  await phone.signInAndAdd(emailOf("ann"));
  await laptop.save("sorry");
  await laptop.signInAndAdd(emailOf("ann"));

  await laptop.expectSaved("hello", "how-much", "sorry");
  await phone.expectSaved("hello", "how-much", "sorry");
  await laptop.expectOpened("hello", "how-much", "sorry");
});

test("a save and a removal without a signal reach the other device", async ({ browser }) => {
  const [phone, laptop] = await open(browser);
  await phone.save("hello");
  await phone.save("sorry");
  await phone.signInAndAdd(emailOf("ann"));
  await laptop.signIn(emailOf("ann"));
  await phone.visit("/phrases/hello");
  await laptop.visit("/phrases/where-toilet");

  await phone.signal(false);
  await laptop.signal(false);
  await phone.tapSave(false);
  await laptop.tapSave(true);
  await phone.leave();
  await laptop.leave();
  await phone.signal(true);
  await laptop.signal(true);

  await phone.visit("/saved");
  await laptop.expectSaved("sorry", "where-toilet");
  await phone.expectSaved("sorry", "where-toilet");
});

test("who comes back to an open laptop finds what was just saved on the phone", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  await phone.signIn(emailOf("ann"));
  await laptop.signIn(emailOf("ann"));
  await laptop.visit("/phrases/hello");
  await phone.save("hello");
  await phone.leave();
  await phone.atRest();

  const save = laptop.page.getByRole("button", { name: "Save phrase" });
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await expect
    .poll(
      async () => {
        await laptop.leave();
        await laptop.comeBack();
        return save.getAttribute("aria-pressed");
      },
      { timeout: 20_000, intervals: [1_000] },
    )
    .toBe("true");
});

test("a phrase that was removed on both devices and saved again on one stays saved", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  await phone.save("hello");
  await phone.signInAndAdd(emailOf("ann"));
  await laptop.signIn(emailOf("ann"));
  await phone.visit("/phrases/hello");
  await laptop.visit("/phrases/hello");

  await laptop.signal(false);
  await laptop.tapSave(false);
  await phone.tapSave(false);
  await phone.leave();
  await phone.atRest();
  await laptop.signal(true);
  await laptop.visit("/phrases/hello");
  await laptop.tapSave(true);
  await laptop.leave();
  await laptop.atRest();

  await phone.expectSaved("hello");
  await laptop.expectSaved("hello");
});

test("a sign-out empties the device, and the next sign-in brings everything back", async ({
  browser,
}) => {
  const phone = await Device.open(browser, "phone");
  await phone.save("hello");
  await phone.signInAndAdd(emailOf("ann"));
  await phone.signOut();
  await phone.start();
  await phone.expectSaved();

  await phone.signIn(emailOf("ann"));
  await phone.expectSaved("hello");
});

test("nobody gets the phrases of somebody else, and a no keeps them apart", async ({ browser }) => {
  const [phone, laptop] = await open(browser);
  await phone.save("hello");
  await phone.signInAndAdd(emailOf("ann"));
  await phone.signOut();
  await phone.start();
  await phone.save("sorry");
  phone.sent.length = 0;

  await phone.signIn(emailOf("ben"));
  const question = phone.page.getByRole("dialog", { name: "Is this phrase yours?" });
  await expect(question).toBeVisible();
  expect(phone.sent.join()).not.toMatch(/hello|sorry/);
  await question.getByRole("button", { name: "No, it is not mine" }).click();
  await phone.expectKept("streetthai.claims.v1");
  await phone.start();
  await phone.save("where-toilet");
  await phone.expectSaved("where-toilet");

  await laptop.signIn(emailOf("ben"));
  await laptop.expectSaved("where-toilet");
});

test("a yes brings what was learned after a sign-out into the account", async ({ browser }) => {
  const [phone, laptop] = await open(browser);
  await phone.save("hello");
  await phone.signInAndAdd(emailOf("ann"));
  await phone.signOut();
  await phone.start();
  await phone.save("sorry");
  await phone.signIn(emailOf("ann"));

  await phone.page.getByRole("button", { name: "Yes, add it to my account" }).click();
  const answered = phone.page.waitForEvent("load");
  await phone.page.getByRole("button", { name: "Go on" }).click();
  await answered;

  await phone.expectSaved("hello", "sorry");
  await laptop.signIn(emailOf("ann"));
  await laptop.expectSaved("hello", "sorry");
});

test("a sign-out without a signal keeps what was not sent, and sends it after the next sign-in", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  await phone.signIn(emailOf("ann"));
  await phone.visit("/phrases/hello");
  const isApi = "**/api/v1/**";
  await phone.page.route(isApi, (route) => route.abort());
  await phone.tapSave(true);
  await phone.page.goto("/settings/account");
  await phone.page.getByRole("button", { name: "Sign out" }).click();
  await phone.expectEmptyStart();
  await phone.page.unroute(isApi);
  await phone.start();
  await phone.expectSaved();

  await phone.signIn(emailOf("ann"));
  await phone.expectSaved("hello");
  await laptop.signIn(emailOf("ann"));
  await laptop.expectSaved("hello");
});

test("after a session has ended the app asks whose account it is, and nothing of somebody else joins it", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  const ann = emailOf("ann");
  await laptop.save("hello");
  await laptop.signInAndAdd(ann);
  await laptop.page.request.get("/test/end-sessions", { params: { email: ann } });

  const itsCode = /\/ended-session/;
  await laptop.page.route(itsCode, (route) => route.abort());
  const isMissing = laptop.page.waitForEvent("requestfailed", (request) =>
    itsCode.test(request.url()),
  );
  await laptop.page.goto("/saved");
  await isMissing;
  const bookmark = laptop.page.getByRole("button", { name: "Save phrase" });
  await expect(bookmark).toHaveAttribute("aria-pressed", "true");
  await laptop.page.unroute(itsCode);

  await laptop.page.goto("/saved");
  const question = laptop.page.getByRole("dialog", { name: "Is this your account?" });
  await question.getByRole("button", { name: "No, start with an empty app" }).click();
  await laptop.expectEmptyStart();
  await laptop.start();
  await laptop.save("sorry");

  await laptop.signIn(ann);
  const claim = laptop.page.getByRole("dialog", { name: "Is this phrase yours?" });
  await claim.getByRole("button", { name: "No, it is not mine" }).click();
  await laptop.expectSaved("hello");
  await phone.signIn(ann);
  await phone.expectSaved("hello");
});

test("after a session has ended somebody without a signal goes on, and at the next sign-in a yes or a no decides", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  const ann = emailOf("ann");
  await phone.save("hello");
  await phone.signInAndAdd(ann);
  await laptop.signIn(ann);
  await phone.page.request.get("/test/end-sessions", { params: { email: ann } });
  for (const device of [phone, laptop]) {
    await device.page.goto("/settings");
    const question = device.page.getByRole("dialog", { name: "Is this your account?" });
    await question.getByRole("button", { name: "Go on without signing in" }).click();
    await expect(question).toBeHidden();
    await device.visit("/phrases/sorry");
    await device.signal(false);
    await device.tapBookmark(true);
    await device.signal(true);
    await device.expectSaved("hello", "sorry");
    device.sent.splice(0);
    await device.signInAgain(ann);
  }

  const ofLaptop = laptop.page.getByRole("dialog", { name: "Is this phrase yours?" });
  await laptop.partFrom(ofLaptop);
  await laptop.expectSaved("hello");
  const ofPhone = phone.page.getByRole("dialog", { name: "Is this phrase yours?" });
  await expect(ofPhone).toBeVisible();
  expect([...phone.sent, ...laptop.sent].join()).not.toContain("sorry");

  await ofPhone.getByRole("button", { name: "Yes, add it to my account" }).click();
  await phone.page.getByRole("button", { name: "Go on" }).click();
  await phone.expectSaved("hello", "sorry");
  await laptop.expectSaved("hello", "sorry");
});

test("two tabs of one laptop save, and after a sign-out in one the other shows nothing of it", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  await laptop.signIn(emailOf("ann"));
  const second = await laptop.secondTab();
  await laptop.visit("/phrases/hello");
  await second.goto("/phrases/sorry");
  await expect(second.locator("html")).toHaveAttribute("data-hydrated", "true");
  await laptop.tapSave(true);
  await laptop.tapSave(true, second);
  await laptop.leave();
  await laptop.leave(second);
  await laptop.atRest();
  await phone.signIn(emailOf("ann"));
  await phone.expectSaved("hello", "sorry");

  await laptop.signOut();
  await laptop.start();
  await expect(second.getByRole("button", { name: "Save phrase" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});
