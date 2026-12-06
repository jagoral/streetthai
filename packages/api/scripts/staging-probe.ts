import { treaty } from "@elysia/eden";
import type { App } from "../index.ts";

declare const process: {
  argv: string[];
  env: Record<string, string | undefined>;
  exit(code: number): never;
};

const origin = process.argv[2] ?? "https://staging.streetthai.app";
const email = process.argv[3] ?? "delivered@resend.dev";
const resendKey = process.env["RESEND_API_KEY"] ?? "";
const t0 = performance.now();
const ms = () => Math.round(performance.now() - t0);

const sent = await post("/api/v1/auth/email-otp/send-verification-otp", { email, type: "sign-in" });
log("otp.sent", { status: sent.status });
const code = await readCodeFromResend(email);
log("otp.read", { found: code !== undefined });
const signedIn = await post("/api/v1/auth/sign-in/email-otp", { email, otp: code });
const token = signedIn.headers.get("set-auth-token") ?? "";
log("sign_in", { status: signedIn.status, hasToken: token !== "" });

const api = treaty<App>(origin, { headers: { authorization: `Bearer ${token}` } }).api.v1;
const anonymous = await treaty<App>(origin).api.v1.learner.get();
log("protected.anonymous", { status: anonymous.error?.status, body: anonymous.error?.value });
const learner = await api.learner.get();
log("protected.signed_in", { status: learner.status });

const handoffId = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
const early = await api["auth-handoff"]({ handoffId }).claim.post();
const completed = await api["auth-handoff"]({ handoffId }).complete.post();
const claimed = await api["auth-handoff"]({ handoffId }).claim.post();
const again = await api["auth-handoff"]({ handoffId }).claim.post();
const verified = await post("/api/v1/auth/one-time-token/verify", {
  token: claimed.data?.oneTimeToken,
});
log("handoff", {
  earlyClaim: early.error?.status,
  complete: completed.status,
  claim: claimed.status,
  secondClaim: again.error?.status,
  verify: verified.status,
  sameSession: verified.headers.get("set-auth-token") === token,
});

const stream = await api.sync["learner-settings"].stream.get();
const arrivals: { event: string; at: number }[] = [];
const reading = (async () => {
  if (stream.data === null) return;
  for await (const chunk of stream.data) {
    arrivals.push({ event: chunk.event, at: ms() });
    if (arrivals.filter((a) => a.event === "change").length >= 3) break;
  }
})();
await sleep(500);
let master: { id: string; politeParticle: "krap" | "ka"; _deleted: boolean } | undefined = (
  await api.sync["learner-settings"].pull.post({ checkpoint: null, limit: 10 })
).data?.documents[0];
const pushes: number[] = [];
for (const politeParticle of ["krap", "ka", "krap"] as const) {
  const next = { id: "default", politeParticle, _deleted: false };
  pushes.push(ms());
  const pushed = await api.sync["learner-settings"].push.post([
    master === undefined
      ? { newDocumentState: next }
      : { assumedMasterState: master, newDocumentState: next },
  ]);
  if ((pushed.data?.length ?? 1) !== 0) log("push.conflict", { conflicts: pushed.data });
  master = next;
  await sleep(300);
}
await Promise.race([reading, sleep(10_000)]);
log("sse", { pushes, arrivals });
const pulled = await api.sync["learner-settings"].pull.post({ checkpoint: null, limit: 10 });
log("pull", { documents: pulled.data?.documents, checkpoint: pulled.data?.checkpoint });
process.exit(0);

async function post(path: string, body: unknown): Promise<Response> {
  return fetch(`${origin}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify(body),
  });
}

async function readCodeFromResend(to: string): Promise<string | undefined> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const list = await fetch("https://api.resend.com/emails?limit=5", {
      headers: { authorization: `Bearer ${resendKey}` },
    });
    const listed = (await list.json()) as {
      data?: { id: string; to: string[]; subject: string }[];
    };
    const latest = listed.data?.find((mail) => mail.to.includes(to));
    const match = latest === undefined ? null : /^(\d{6}) /.exec(latest.subject);
    if (match?.[1] !== undefined) return match[1];
    await sleep(1000);
  }
  return undefined;
}

function sleep(duration: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, duration));
}

function log(event: string, fields: Record<string, unknown>): void {
  console.log(JSON.stringify({ at: ms(), event, ...fields }));
}
