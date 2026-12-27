# Railway EU West behind Cloudflare hosts `apps/web`, Neon Postgres holds server data, and every PR gets its own preview on the database of staging

`apps/web` runs as one long-lived Bun server on Railway in `europe-west4` (Netherlands), behind the Cloudflare proxy on `streetthai.app`. Server data lives in Neon Postgres 18 in `aws-eu-central-1` (Frankfurt), reached through Drizzle on Bun's built-in Postgres client. Each pull request gets a Railway PR environment, which goes when the PR closes. **It uses the database of staging, so a migration in an open PR changes staging before anybody has reviewed it.** The [TOM-65](https://linear.app/tomasz-goral/issue/TOM-65) spike passed every host, preview and streaming gate on this setup; the evidence comment on that issue holds the raw numbers. No spike code was merged, so what only the spike had is not in the app: a database for each preview, and sign-in on one.

The setup follows the project's technology values. Bun stays the runtime in production as well as locally and in CI ([ADR-0003](0003-bun-toolchain.md)). The server never sleeps, so there is no cold start. Staging and production are two branches of one Neon project, not two database servers.

```mermaid
flowchart LR
  L["Learner (PWA)"] --> CF["Cloudflare proxy (streetthai.app)"]
  N["NitroUI app"] --> CF
  CF --> R["Railway europe-west4: bun apps/web/scripts/start.ts"]
  R --> PG["Neon Postgres, Frankfurt (branches staging and main)"]
  R --> RS["Resend EU (sign-in codes)"]
  P["Paddle"] -->|"signed webhook"| CF
```

## The gates passed on a real deploy

| ID | Gate | Result |
| -- | -- | -- |
| G1 | `apps/web` builds on Bun and runs on Railway behind Cloudflare, offline PWA intact | PASS: Railpack runs `bun --bun vite build` (Nitro preset `bun`, about 6 s). The offline and shell e2e specs passed 15/15 with `--repeat-each=5` through Cloudflare, and 15/15 on the bare Railway domain |
| G2 | A PR gets a preview with its own Neon branch and migrations; closing the PR removes both | PASS in the spike, not built in the app: the environment appeared 3 s after the PR opened and served sign-in and sync. Closing the PR removed the environment after 11 s and the Neon branch after 12 s |
| G5 | SSE arrives incrementally through Cloudflare to Eden | PASS: each event arrived 360-430 ms after its write, at the same spacing as the writes. An idle stream stayed open for 130 s with an 8 s heartbeat |

| ID | Criterion | Score (0-3) | Evidence |
| -- | -- | -- | -- |
| N1 | Latency | 2 | From Railway Singapore (Cloudflare `SIN`, the nearest point to Bangkok), time to first byte was 240 ms on a new connection and 212 ms warm through Cloudflare, and 195/178 ms on the bare Railway domain. An EU number was not measured from a neutral vantage point |
| N2 | Cost | 3 | About $50 a month at launch and $90-180 at 10x (see below) |
| N3 | Paddle sandbox webhook reaches staging | 3 | A `transaction.completed` simulation reached `/api/v1/webhooks/paddle`, passed the HMAC check and got 200 |
| N4 | Push to live | 3 | 58-65 s for both staging and PR previews; the first deploy of a new service took 1 min 41 s |

## Railway runs the Nitro `bun` server with a boot script

The service builds with `cd apps/web && bun --bun vite build` and starts with `bun apps/web/scripts/start.ts`. Before importing `.output/server/index.mjs`, the boot script validates the environment, runs the Drizzle migrations in `apps/web/drizzle/` and logs one `boot.database_ready` event. Set these on the service, not in a `railway.json`:

- **Region:** `europe-west4-drams3a` on every service. Railway ignores regions in config files, and a new service otherwise lands in US East.
- **Health check:** `/api/v1/health`, with a 120 s window for a first migration.
- **Port:** `PORT=3000`, which the Railway domain targets.
- **Variables:** server keys live in Railway variables and are validated at boot ([`packages/env`](../../packages/env)), never in the repo.

## Previews share the database of `staging` and cannot sign anybody in

The project's PR base environment is `staging`, so a PR environment inherits staging's services and variables, `DATABASE_URL` and `BETTER_AUTH_URL` among them. [`start.ts`](../../apps/web/scripts/start.ts) takes both as they are. This has three effects:

- **An open PR with a new file in `apps/web/drizzle/` migrates staging** as soon as its preview starts. A migration that changes or drops something would reach the testers before its review. So nobody opens such a PR, not even as a draft, without a yes from the owner or the thread that merges for them. Tests on PGlite show the migration before that.
- **Whatever a preview writes is in staging.** Look at pages there as a guest, and never test a deletion or a payment. The Paddle webhooks go to staging in any case.
- **A preview sends no sign-in code.** Better Auth believes that its address is staging's and refuses the request with "Invalid origin". Sign-in can be tried on staging only.

The field `databaseHost` of the event `boot.database_ready` in the Railway logs shows which database a server uses.

**A database for each preview is planned, and none of it is built.** At its start, a service whose `RAILWAY_ENVIRONMENT_NAME` ends in `-pr-<n>` would find or create the Neon branch `preview/<environment name>` from `staging`, with an expiry of 14 days, and take its base URL from `RAILWAY_PUBLIC_DOMAIN`. A workflow would delete the branch when the PR closes. It needs a Neon API key that is limited to this project, in Railway `staging` and in GitHub Actions.

## Staging is the long-lived environment, and production follows `main`

`staging.streetthai.app` points to Railway `staging` and the Neon `staging` branch. It receives the Paddle sandbox webhooks, because PR previews come and go. Production will get its own Railway environment on the Neon `main` branch and `streetthai.app` when the app launches.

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
- **A database for each preview would start as a copy of `staging`,** users and sessions included. Fork previews from a branch without data of learners instead.
- **Neon Free limits a database for each preview.** The Free plan rejects a custom `suspend_timeout_seconds` on a new branch (HTTP 412) and caps a project at 10 branches, which leaves room for about 7 open PRs. Move to Launch before more PRs than that are open at once.
- **Migrations run at boot on one replica.** Drizzle's migrator takes no lock, so add a pre-deploy migration step before running more than one replica.
- **SSE needs a heartbeat under 10 s.** Bun closes a connection that is idle for 10 s, and Cloudflare closes one that is idle for about 100 s. Stream routes send a `heartbeat` event every 8 s.
- **Cloudflare must respect origin cache headers.** The zone's Browser Cache TTL was set to "Respect existing headers" after Cloudflare rewrote `sw.js` to `max-age=14400`. Nitro's route rule sends `cache-control: no-cache` for `/sw.js`, so a new service worker reaches learners on their next visit.
