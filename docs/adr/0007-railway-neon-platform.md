# Railway EU West behind Cloudflare hosts `apps/web`, Neon Postgres holds server data, and every PR gets its own preview and database branch

`apps/web` runs as one long-lived Bun server on Railway in `europe-west4` (Netherlands), behind the Cloudflare proxy on `streetthai.app`. Server data lives in Neon Postgres 18 in `aws-eu-central-1` (Frankfurt), reached through Drizzle on Bun's built-in Postgres client. Each pull request gets a Railway PR environment with its own Neon branch, created when the preview boots and deleted when the PR closes. The [TOM-65](https://linear.app/tomasz-goral/issue/TOM-65) spike passed every host, preview and streaming gate on this setup; the evidence comment on that issue holds the raw numbers, and no spike code was merged.

The setup follows the project's technology values. Bun stays the runtime in production as well as locally and in CI ([ADR-0003](0003-bun-toolchain.md)). The server never sleeps, so there is no cold start. A preview database costs one Neon branch instead of a second database server.

```mermaid
flowchart LR
  L["Learner (PWA)"] --> CF["Cloudflare proxy (streetthai.app)"]
  N["NitroUI app"] --> CF
  CF --> R["Railway europe-west4: bun apps/web/scripts/start.ts"]
  R --> PG["Neon Postgres, Frankfurt (branch per environment)"]
  R --> RS["Resend EU (sign-in codes)"]
  P["Paddle"] -->|"signed webhook"| CF
```

## The gates passed on a real deploy

| ID | Gate | Result |
| -- | -- | -- |
| G1 | `apps/web` builds on Bun and runs on Railway behind Cloudflare, offline PWA intact | PASS: Railpack runs `bun --bun vite build` (Nitro preset `bun`, about 6 s). The offline and shell e2e specs passed 15/15 with `--repeat-each=5` through Cloudflare, and 15/15 on the bare Railway domain |
| G2 | A PR gets a preview with its own Neon branch and migrations; closing the PR removes both | PASS: the environment appeared 3 s after the PR opened and served sign-in and sync. Closing the PR removed the environment after 11 s and the Neon branch after 12 s |
| G5 | SSE arrives incrementally through Cloudflare to Eden | PASS: each event arrived 360-430 ms after its write, at the same spacing as the writes. An idle stream stayed open for 130 s with an 8 s heartbeat |

| ID | Criterion | Score (0-3) | Evidence |
| -- | -- | -- | -- |
| N1 | Latency | 2 | From Railway Singapore (Cloudflare `SIN`, the nearest point to Bangkok), time to first byte was 240 ms on a new connection and 212 ms warm through Cloudflare, and 195/178 ms on the bare Railway domain. An EU number was not measured from a neutral vantage point |
| N2 | Cost | 3 | About $50 a month at launch and $90-180 at 10x (see below) |
| N3 | Paddle sandbox webhook reaches staging | 3 | A `transaction.completed` simulation reached `/api/v1/webhooks/paddle`, passed the HMAC check and got 200 |
| N4 | Push to live | 3 | 58-65 s for both staging and PR previews; the first deploy of a new service took 1 min 41 s |

## Railway runs the Nitro `bun` server with a boot script

The service builds with `cd apps/web && bun --bun vite build` and starts with `bun apps/web/scripts/start.ts`. Before importing `.output/server/index.mjs`, the boot script resolves the database, runs the Drizzle migrations in `apps/web/drizzle/` and logs one `boot.database_ready` event. Set these on the service, not in a `railway.json`:

- **Region:** `europe-west4-drams3a` on every service. Railway ignores regions in config files, and a new service otherwise lands in US East.
- **Health check:** `/api/v1/health`, with a 120 s window for a first migration.
- **Port:** `PORT=3000`, which the Railway domain targets.
- **Variables:** server keys live in Railway variables and are validated at boot ([`packages/env`](../../packages/env)), never in the repo.

## Previews fork from `staging`, and each one creates its own Neon branch

The project's PR base environment is `staging`, so a PR environment inherits staging's services and variables. At boot, a service whose `RAILWAY_ENVIRONMENT_NAME` ends in `-pr-<n>` finds or creates the Neon branch `preview/<environment name>` from `staging`, with a 14-day expiry as a safety net. It then sets `DATABASE_URL` to that branch's pooled connection string. Better Auth takes its base URL from `RAILWAY_PUBLIC_DOMAIN` in a PR environment, because the inherited `BETTER_AUTH_URL` points at staging. A `pull_request: closed` workflow (`.github/workflows/preview-db-cleanup.yml`) deletes the branch when the PR closes. `NEON_API_KEY` is an organization key scoped to the StreetThai Neon project only, stored in Railway `staging` and as a GitHub Actions secret.

## Staging is the long-lived environment, and production follows `main`

`staging.streetthai.app` points to Railway `staging` and the Neon `staging` branch. It receives the Paddle sandbox webhooks, because PR previews come and go. Production gets its own Railway environment on the Neon `main` branch and `streetthai.app` when the app launches.

## Railway Hobby keeps launch cost near $50 a month

The spike's server used 0.21-0.29 GB of RAM and almost no CPU, which is about $3 a month per always-on service at Railway's $10 per GB-month and $20 per vCPU-month. The workspace stays on Hobby ($5 a month including $5 of usage), whose limits (6 replicas, 48 GB RAM) cover production, staging and previews; move to Pro only for team seats or more replicas. The launch column matches the monthly ops in the Product Vision 02 chapter.

| Item | Launch (about 5k monthly learners) | 10x |
| -- | -- | -- |
| Railway Hobby plus usage (production, staging, previews) | $15 | $25-55 |
| Neon Launch ($0.106 per CU-hour, scale to zero, $0.35 per GB-month) | $12 | $40-80 |
| Resend Pro (sign-in codes and capped nudges) | $20 | $20-35 |
| Cloudflare (DNS and proxy free; R2 audio at `audio.streetthai.app`) | $5 | $5-10 |
| **Total** | **about $52** | **about $90-180** |

## Consequences

- **The base environment must track `main`.** Railway forks only services whose tracked branch is the PR's base branch: a PR into `main` created no environment while `staging` tracked another branch. Point `staging` at `main` once the platform code lands.
- **Previews copy staging's data.** A preview branch starts as a copy of `staging`, users and sessions included. Before real learners exist on staging, fork previews from a seed branch that holds no learner data.
- **Neon Free limits.** The Free plan rejects a custom `suspend_timeout_seconds` on a new branch (HTTP 412) and caps a project at 10 branches, which leaves room for about 7 open PRs. Move to Launch before more PRs than that are open at once.
- **Migrations run at boot on one replica.** Drizzle's migrator takes no lock, so add a pre-deploy migration step before running more than one replica.
- **SSE needs a heartbeat under 10 s.** Bun closes a connection that is idle for 10 s, and Cloudflare closes one that is idle for about 100 s. Stream routes send a `heartbeat` event every 8 s.
- **Cloudflare must respect origin cache headers.** The zone's Browser Cache TTL was set to "Respect existing headers" after Cloudflare rewrote `sw.js` to `max-age=14400`. Nitro's route rule sends `cache-control: no-cache` for `/sw.js`, so a new service worker reaches learners on their next visit.
- **One replica fans out sync changes in memory.** Running a second replica needs Postgres `LISTEN/NOTIFY` or a broker behind the sync stream ([ADR-0008](0008-better-auth-and-rxdb-sync.md)).
