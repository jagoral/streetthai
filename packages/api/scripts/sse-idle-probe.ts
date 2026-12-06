declare const process: { argv: string[]; env: Record<string, string | undefined> };

const origin = process.argv[2] ?? "https://staging.streetthai.app";
const seconds = Number(process.argv[3] ?? "130");
const email = "delivered@resend.dev";
const t0 = performance.now();
const ms = () => Math.round(performance.now() - t0);

await post("/api/v1/auth/email-otp/send-verification-otp", { email, type: "sign-in" });
const code = await readCode();
const signedIn = await post("/api/v1/auth/sign-in/email-otp", { email, otp: code });
const token = signedIn.headers.get("set-auth-token") ?? "";
const abort = new AbortController();
setTimeout(() => abort.abort(), seconds * 1000);
const events: string[] = [];
try {
  const response = await fetch(`${origin}/api/v1/sync/learner-settings/stream`, {
    headers: { authorization: `Bearer ${token}` },
    signal: abort.signal,
  });
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  for (let read = await reader?.read(); read && !read.done; read = await reader?.read()) {
    for (const line of decoder.decode(read.value).split("\n")) {
      if (line.startsWith("event:")) events.push(`${line.slice(6).trim()}@${ms()}`);
    }
  }
  console.log(JSON.stringify({ ended: "server-closed", at: ms(), events }));
} catch (error) {
  console.log(JSON.stringify({ ended: String(error).slice(0, 80), at: ms(), events }));
}

async function post(path: string, body: unknown): Promise<Response> {
  return fetch(`${origin}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify(body),
  });
}

async function readCode(): Promise<string | undefined> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const list = await fetch("https://api.resend.com/emails?limit=5", {
      headers: { authorization: `Bearer ${process.env["RESEND_API_KEY"] ?? ""}` },
    });
    const listed = (await list.json()) as { data?: { to: string[]; subject: string }[] };
    const match = /^(\d{6}) /.exec(listed.data?.find((m) => m.to.includes(email))?.subject ?? "");
    if (match?.[1] !== undefined) return match[1];
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return undefined;
}
