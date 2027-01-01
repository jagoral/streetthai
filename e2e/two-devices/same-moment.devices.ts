import { expect, test, type APIRequestContext } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const devices = 4;

interface Answer {
  readonly entries: readonly Entry[];
}

interface Entry {
  readonly id: string;
}

test("four devices of one account send at the very same moment, and nothing is lost", async ({
  request,
}) => {
  const email = "same-moment@example.com";
  const tokens: string[] = [];
  for (let device = 0; device < devices; device += 1) tokens.push(await signIn(request, email));
  const [first = ""] = tokens;
  await exchange(request, first, ["first"]);

  await request.get("/test/hold", { params: { email, until: devices } });
  const answers = await Promise.all(
    tokens.map((token, device) => exchange(request, token, [`a-${device}`, `b-${device}`])),
  );

  for (const [device, ids] of answers.entries()) {
    expect(ids).toEqual(expect.arrayContaining(["first", `a-${device}`, `b-${device}`]));
  }
  expect((await exchange(request, first, [])).toSorted()).toEqual(
    ["first", ...tokens.flatMap((_, device) => [`a-${device}`, `b-${device}`])].toSorted(),
  );
});

test("four devices checked one line, send at the very same moment, and every check stays", async ({
  request,
}) => {
  const email = "same-line@example.com";
  const tokens: string[] = [];
  for (let device = 0; device < devices; device += 1) tokens.push(await signIn(request, email));
  const [first = ""] = tokens;
  const line = { kind: "checks", id: "eaten-yet", before: [] };
  const none = { unsaid: [], passed: [], unsure: [], failed: [] };
  await sendEntries(request, first, [{ ...line, ...none, passed: ["2027-01-01"] }]);

  await request.get("/test/hold", { params: { email, until: devices } });
  const answers = await Promise.all(
    [
      { failed: ["2027-01-02"] },
      { unsure: ["2027-01-03"] },
      { passed: ["2027-01-04"] },
      { unsaid: ["2027-01-05"] },
    ].map((check, device) =>
      sendEntries(request, tokens[device] ?? "", [{ ...line, ...none, ...check }]),
    ),
  );

  for (const answer of answers) expect(answer.status()).toBe(200);
  const { entries }: Answer = await (await send(request, first, [])).json();
  expect(entries).toEqual([
    {
      ...line,
      unsaid: ["2027-01-05"],
      passed: ["2027-01-01", "2027-01-04"],
      unsure: ["2027-01-03"],
      failed: ["2027-01-02"],
    },
  ]);
});

test("an account that was deleted takes no more progress, and its session is over", async ({
  request,
}) => {
  const email = "deleted@example.com";
  const token = await signIn(request, email);
  await exchange(request, token, ["hello"]);
  await request.get("/test/delete-account", { params: { email } });

  const response = await send(request, token, ["bye"]);
  expect(response.status()).toBe(401);
  expect(await exchange(request, await signIn(request, email), [])).toEqual([]);
});

for (const [first, status] of [
  ["exchange", 200],
  ["deletion", 401],
] as const) {
  test(`a deletion and an exchange at the very same moment leave nothing behind, with the ${first} first`, async ({
    request,
  }) => {
    const email = `${first}-first@example.com`;
    const token = await signIn(request, email);
    await exchange(request, token, ["hello"]);

    await request.get("/test/hold", { params: { email, until: 2 } });
    const sending = () => send(request, token, ["bye"]);
    const deleting = () => request.get("/test/delete-account", { params: { email } });
    const waiting = () => request.get("/test/waiting", { params: { email, count: 1 } });
    const answers = { exchange: sending, deletion: deleting };
    const one = answers[first]();
    await waiting();
    const other = first === "exchange" ? deleting() : sending();
    const [response] = first === "exchange" ? [await one, await other] : [await other, await one];

    expect(response.status()).toBe(status);
    expect((await sending()).status()).toBe(401);
    expect(await exchange(request, await signIn(request, email), [])).toEqual([]);
  });
}

async function signIn(request: APIRequestContext, email: string): Promise<string> {
  const path = "/api/v1/auth";
  await request.post(`${path}/email-otp/send-verification-otp`, {
    data: { email, type: "sign-in" },
  });
  const otp = await (await request.get("/test/code", { params: { email } })).text();
  const response = await request.post(`${path}/sign-in/email-otp`, { data: { email, otp } });
  expect(response.status()).toBe(200);
  return response.headers()["set-auth-token"] ?? "";
}

function send(request: APIRequestContext, token: string, ids: readonly string[]) {
  const openedOn = new Date().toISOString().slice(0, 10);
  return sendEntries(
    request,
    token,
    ids.map((id) => ({
      kind: "phrase",
      id,
      isHeard: true,
      isBuilt: false,
      isStarted: false,
      openedOn,
      turn: 1,
    })),
  );
}

function sendEntries(request: APIRequestContext, token: string, entries: readonly object[]) {
  return request.post("/api/v1/learner/progress", {
    headers: { authorization: `Bearer ${token}` },
    data: { since: null, entries },
  });
}

/** Sends phrases, and answers the ids of all that the account holds then. */
async function exchange(
  request: APIRequestContext,
  token: string,
  ids: readonly string[],
): Promise<string[]> {
  const response = await send(request, token, ids);
  expect(response.status()).toBe(200);
  const { entries }: Answer = await response.json();
  return entries.map(({ id }) => id);
}
