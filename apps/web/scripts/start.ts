import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import { join } from "node:path";

class MissingVariableError extends Error {
  override readonly name = "MissingVariableError";

  constructor(key: string) {
    super(`${key} is missing`);
  }
}

class NeonRequestError extends Error {
  override readonly name = "NeonRequestError";

  constructor(method: string, path: string, status: number) {
    super(`Neon ${method} ${path} answered ${status}`);
  }
}

const startedAt = performance.now();
const environmentName = process.env["RAILWAY_ENVIRONMENT_NAME"] ?? "";
const previewDatabaseUrl = /-pr-\d+$/.test(environmentName)
  ? await previewBranchDatabaseUrl(environmentName)
  : undefined;
if (previewDatabaseUrl !== undefined) process.env["DATABASE_URL"] = previewDatabaseUrl;

const databaseUrl = process.env["DATABASE_URL"];
if (databaseUrl === undefined) throw new MissingVariableError("DATABASE_URL");
const migrationsFolder = join(import.meta.dirname, "..", "drizzle");
await migrate(drizzle({ connection: { url: databaseUrl, max: 1 } }), { migrationsFolder });
console.log(
  JSON.stringify({
    event: "boot.database_ready",
    environment: environmentName,
    preview: previewDatabaseUrl !== undefined,
    ms: Math.round(performance.now() - startedAt),
  }),
);

await import(join(import.meta.dirname, "..", ".output", "server", "index.mjs"));

async function previewBranchDatabaseUrl(name: string): Promise<string> {
  const projectId = required("NEON_PROJECT_ID");
  const branchName = `preview/${name}`;
  const branches = await neon<{ branches: { id: string; name: string }[] }>(
    `/projects/${projectId}/branches?search=${encodeURIComponent(branchName)}`,
  );
  let branch = branches.branches.find((candidate) => candidate.name === branchName);
  if (branch === undefined) {
    const parent = await neon<{ branches: { id: string; name: string }[] }>(
      `/projects/${projectId}/branches?search=staging`,
    );
    const parentId = parent.branches.find((candidate) => candidate.name === "staging")?.id;
    const created = await neon<{ branch: { id: string; name: string } }>(
      `/projects/${projectId}/branches`,
      {
        method: "POST",
        body: JSON.stringify({
          branch: {
            name: branchName,
            parent_id: parentId,
            expires_at: new Date(Date.now() + 14 * 86_400_000).toISOString(),
          },
          endpoints: [{ type: "read_write", suspend_timeout_seconds: 300 }],
        }),
      },
    );
    branch = created.branch;
    console.log(JSON.stringify({ event: "boot.preview_branch_created", branch: branchName }));
  }
  const uri = await neon<{ uri: string }>(
    `/projects/${projectId}/connection_uri?branch_id=${branch.id}&database_name=streetthai&role_name=streetthai_owner&pooled=true`,
  );
  return uri.uri;
}

async function neon<T>(path: string, init: RequestInit = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`https://console.neon.tech/api/v2${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${required("NEON_API_KEY")}`,
        "content-type": "application/json",
      },
    });
    if (response.ok) return (await response.json()) as T;
    if (response.status !== 423 || attempt >= 10) {
      throw new NeonRequestError(init.method ?? "GET", path, response.status);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

function required(key: string): string {
  const value = process.env[key];
  if (value === undefined || value === "") throw new MissingVariableError(key);
  return value;
}
