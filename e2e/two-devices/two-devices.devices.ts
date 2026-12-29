import { expect, test, type Browser } from "@playwright/test";
import { fakeCheckout, issuedCode } from "../fake-checkout.ts";
import { landingTitle, startAndSkip } from "../first-phrase.ts";
import { Device, isExchange } from "./device.ts";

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
        await laptop.glanceAway();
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

test("whoever has an account signs in on the first page of a new device, and goes to Home and not into the introduction", async ({
  browser,
}) => {
  const ann = emailOf("ann");
  const phone = await Device.open(browser, "phone");
  await phone.save("hello");
  await phone.signInAndAdd(ann);
  const laptop = await Device.openNew(browser, "laptop");
  const home = laptop.page.getByRole("heading", { name: "StreetThai", level: 1 });
  await laptop.page.goto("/");
  await laptop.signInOnFirstPage(ann);
  await expect(home).toBeVisible();
  expect(await laptop.politeWord()).toBe("krap");
  await laptop.expectSaved("hello");

  await phone.signOut();
  await expect(
    phone.page.getByText(/^Signed out\. The progress is safe in the account\./),
  ).toBeVisible();
  await phone.signInOnFirstPage(ann);
  await expect(phone.page.getByRole("heading", { name: "StreetThai", level: 1 })).toBeVisible();
  await phone.expectSaved("hello");
});

test("somebody who signs in on the first page without a word in the account chooses it, and goes to Home", async ({
  browser,
}) => {
  const phone = await Device.openNew(browser, "phone");
  await phone.page.goto("/");
  await phone.signInOnFirstPage(emailOf("new"));
  await expect(phone.page).toHaveURL(/\/polite-word$/);
  await phone.page.getByRole("radio", { name: /^Women usually say/ }).click();
  await phone.page.getByRole("button", { name: "Go on" }).click();
  await expect(phone.page.getByRole("heading", { name: "StreetThai", level: 1 })).toBeVisible();
  expect(await phone.politeWord()).toBe("ka");
});

test("a save on a laptop that stays open arrives without a change of the window", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  const ann = emailOf("ann");
  await phone.signIn(ann);
  await laptop.signIn(ann);
  await laptop.visit("/phrases/sorry");
  const sent = laptop.page.waitForResponse(isExchange);
  await laptop.tapSave(true);
  await sent;
  await phone.expectSaved("sorry");
});

test("Settings says that the progress is in the account only after the server has confirmed it", async ({
  browser,
}) => {
  const phone = await Device.open(browser, "phone");
  await phone.save("hello");
  await phone.signInAndAdd(emailOf("ann"));
  await phone.visit("/settings");
  const inAccount = phone.page.getByText("Signed in. Your progress is in your account.");
  const onItsWay = phone.page.getByText(
    "Signed in. Your newest progress is not in your account yet.",
  );
  await expect(inAccount).toBeVisible();

  const { promise: mayAnswer, resolve: letAnswer } = Promise.withResolvers<void>();
  await phone.visit("/phrases/sorry");
  await phone.askApi(async (route) => {
    const response = await route.fetch();
    await mayAnswer;
    await route.fulfill({ response }).catch(() => undefined);
  });
  const asked = phone.page.waitForRequest((request) => request.url().endsWith("/progress"));
  await phone.tapSave(true);
  await asked;
  await phone.page.goto("/settings");
  await expect(onItsWay).toBeVisible();
  await expect(inAccount).toBeHidden();

  letAnswer();
  await expect(inAccount).toBeVisible();
});

test("on a new device the polite word of the account counts, and nobody is asked for it again", async ({
  browser,
}) => {
  const ann = emailOf("ann");
  const phone = await Device.open(browser, "phone");
  await phone.save("hello");
  await phone.signInAndAdd(ann);
  const laptop = await Device.openNew(browser, "laptop");
  await laptop.page.goto("/");
  await startAndSkip(laptop.page, "Women");
  await expect(laptop.page.getByRole("heading", { name: "StreetThai" })).toBeVisible();
  await laptop.signIn(ann);
  expect(await laptop.politeWord()).toBe("krap");
  await laptop.visit("/");
  await expect(laptop.page.getByRole("heading", { name: "StreetThai" })).toBeVisible();
  await expect(laptop.page.getByRole("radio")).toHaveCount(0);
  await laptop.expectSaved("hello");
});

test("nobody gets the phrases of somebody else, and a no keeps them apart", async ({ browser }) => {
  const [phone, laptop] = await open(browser);
  await phone.save("hello");
  await phone.signInAndAdd(emailOf("ann"));
  await phone.signOut();
  await phone.start();
  await phone.save("sorry");
  phone.sent.length = 0;

  await phone.signInAgain(emailOf("ben"));
  const question = phone.page.getByRole("dialog", { name: "Is this phrase yours?" });
  await expect(question).toBeVisible();
  expect(phone.sent.join()).not.toMatch(/hello|sorry/);
  await phone.partFrom(question);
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
  await phone.signInAndAdd(emailOf("ann"));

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
  await expect(phone.goodbye).toContainText("hidden, and shows them to nobody");
  await phone.goodbye.getByRole("button", { name: "Go on" }).click();
  await phone.expectEmptyStart();
  await expect(
    phone.page.getByText(/^Signed out\. The progress is still on this phone\./),
  ).toBeVisible();
  await expect(phone.page.getByText(/safe in the account/)).toBeHidden();
  await phone.page.unroute(isApi);
  await phone.start();
  await phone.expectSaved();

  await phone.signIn(emailOf("ann"));
  await phone.expectSaved("hello");
  await laptop.signIn(emailOf("ann"));
  await laptop.expectSaved("hello");
});

test("a second tab asks too when somebody signs in in the first", async ({ browser }) => {
  const laptop = await Device.open(browser, "laptop");
  await laptop.save("hello");
  const second = await laptop.secondTab();
  await laptop.visit("/phrases/sorry", second);
  await laptop.signInAgain(emailOf("ann"));
  await expect(
    laptop.page.getByRole("button", { name: /^Yes, (it is|they are) mine$/ }),
  ).toBeVisible();
  await expect(second.getByRole("button", { name: /^Yes, (it is|they are) mine$/ })).toBeVisible();
});

test("after a session has ended nobody sees the phrases, in no tab, until their owner signs in", async ({
  browser,
}) => {
  const laptop = await Device.open(browser, "laptop");
  const ann = emailOf("ann");
  await laptop.save("hello");
  await laptop.signInAndAdd(ann);
  const second = await laptop.secondTab();
  await laptop.visit("/phrases/hello", second);
  await laptop.askApi((route) => route.fulfill({ status: 401, body: "Sign in to the hotel" }));
  await laptop.page.goto("/phrases/sorry");
  await laptop.tapSave(true);
  await laptop.endSessionsOf(ann);
  const refused = laptop.page.waitForResponse((response) => response.status() === 401);
  await laptop.page.reload();
  await refused;
  await expect(laptop.page.getByRole("button", { name: "Save phrase" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(laptop.endedQuestion).toBeHidden();

  await laptop.askApi((route) => route.continue());
  await laptop.page.reload();
  await expect(laptop.endedQuestion).toContainText(
    `${ann.slice(0, 2)}…${ann.split("@")[0]?.slice(-1)}@e….com`,
  );
  await expect(second.getByRole("dialog", { name: "Is this your account?" })).toBeVisible();
  expect(await laptop.opened()).toEqual([]);
  await laptop.askApi((route) => route.abort());
  await laptop.page.reload();
  await expect(laptop.endedQuestion).toBeVisible();
  expect(await laptop.opened()).toEqual([]);

  await laptop.askApi((route) => route.continue());
  await second.close();
  await laptop.endedQuestion.getByRole("button", { name: "Yes, sign in" }).click();
  await laptop.signInHere(ann);
  await laptop.expectSaved("hello", "sorry");
  const phone = await Device.open(browser, "phone");
  await phone.signIn(ann);
  await phone.expectSaved("hello", "sorry");
});

test("after a session has ended somebody else starts empty, and nothing of one joins the other", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  const ann = emailOf("ann");
  const ben = emailOf("ben");
  await phone.save("hello");
  await phone.signInAndAdd(ann);
  await phone.endSessionsOf(ann);
  await phone.page.goto("/settings");
  await phone.endedQuestion.getByRole("button", { name: "No, start with an empty app" }).click();
  await expect(phone.endedQuestion).toBeHidden();
  await phone.start();
  await phone.expectSaved();
  await phone.save("sorry");

  phone.sent.splice(0);
  await phone.signInAndAdd(ben);
  expect(phone.sent.join()).not.toContain("hello");
  await phone.expectSaved("sorry");
  await laptop.signIn(ben);
  await laptop.expectSaved("sorry");

  await phone.signOut();
  await expect(phone.endedQuestion).toBeHidden();
  await phone.start();
  await phone.signIn(ann);
  await phone.expectSaved("hello");
});

test("what somebody learns in the empty app after an ended session joins the account only after a yes", async ({
  browser,
}) => {
  const [phone, laptop] = await open(browser);
  const ann = emailOf("ann");
  await phone.save("hello");
  await phone.signInAndAdd(ann);
  await laptop.signIn(ann);
  await phone.endSessionsOf(ann);
  for (const device of [phone, laptop]) {
    await device.page.goto("/settings");
    await device.endedQuestion.getByRole("button", { name: "No, start with an empty app" }).click();
    await device.start();
    await device.save("sorry");
    device.sent.splice(0);
    await device.signInAgain(ann);
  }

  const ofLaptop = laptop.page.getByRole("dialog", { name: "Is this phrase yours?" });
  await laptop.partFrom(ofLaptop);
  await laptop.expectSaved("hello");
  const ofPhone = phone.page.getByRole("dialog", { name: "Is this phrase yours?" });
  await expect(ofPhone).toBeVisible();
  expect([...phone.sent, ...laptop.sent].join()).not.toContain("sorry");

  const yes = ofPhone.getByRole("button", { name: "Yes, it is mine" });
  await yes.click();
  const confirm = phone.page.getByRole("button", { name: "Put it into my account" });
  await expect(confirm).toBeVisible();
  await phone.page.reload();
  await expect(ofPhone, "a yes that was not confirmed leaves the question open").toBeVisible();
  expect(phone.sent.join()).not.toContain("sorry");
  await yes.click();
  await phone.loadAnewBy(confirm);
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
  await expect(second.getByRole("dialog"), "only the tab that signed out says so").toHaveCount(0);
  await laptop.start();
  await expect(second.getByRole("button", { name: "Save phrase" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("somebody who comes back and signs in while buying loads the page once, before the payment, and pays once", async ({
  browser,
}) => {
  const { page } = await Device.open(browser, "phone");
  const { opened: payments } = await fakeCheckout(page);
  await page.route("**/api/v1/learner/progress", (route) => route.abort());
  const enterCode = async () => {
    await page.getByRole("textbox", { name: "Email" }).fill("buyer@example.com");
    await page.getByRole("button", { name: "Send 6-digit code" }).click();
    await page.getByLabel("6-digit code").fill(issuedCode);
  };
  await page.goto("/settings");
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await enterCode();
  await expect(page.getByRole("link", { name: /buyer@example\.com/ })).toBeVisible();
  await page.goto("/phrases/hello");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.goto("/settings/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("heading", { name: landingTitle })).toBeVisible();

  await page.goto("/plans");
  const buy = page.getByRole("button", { name: "Try free for 7 days" });
  const goOn = page.getByRole("button", { name: "Go on to the card" });
  await buy.click();
  const isLoadedAnew = page.waitForEvent("load");
  await enterCode();
  await isLoadedAnew;
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(goOn, "nothing was open when the page loaded anew").toHaveCount(0);

  let loads = 0;
  page.on("load", () => (loads += 1));
  await buy.click();
  await page.getByRole("checkbox", { name: /^I hereby consent/ }).check();
  await goOn.click();
  await page.getByRole("button", { name: "Start free trial" }).click();
  await expect(page.getByText("Your 7 free days have started")).toBeVisible();
  expect(loads).toBe(0);
  expect(payments).toHaveLength(1);
});
