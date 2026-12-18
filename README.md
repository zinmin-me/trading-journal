# Tradeon

Tradeon is a private, professional performance workspace for recording trades and executions, reviewing decision quality, and analyzing a trader's edge. It combines a Next.js application with a first-party NestJS API, PostgreSQL persistence, and private Cloudflare R2 chart storage.

## Architecture

```text
Browser → www.tradeon.com → Nginx → Next.js 16 App Router → typed server API client → NestJS REST API
                                                                                     ├→ TypeORM → PostgreSQL 17
                                                                                     └→ StorageService → private Cloudflare R2
```

The web app remains server-rendered for data-heavy routes and uses focused client components for charts, filters, CSV mapping, forms, drag-and-drop upload, and feedback. Every write crosses the validated REST API. API services derive ownership exclusively from the access token and include `user_id` in resource and child-resource lookups.

## Repository

- `src/app` — Next.js routes, layouts, server actions, and web BFF handlers.
- `src/components` — application shell, forms, filters, charts, tables, upload, and feedback.
- `src/lib` — server-only API client, validation, timezone helpers, and display analytics.
- `apps/api/src` — NestJS modules, TypeORM entities/migrations, auth, analytics, imports, and R2 storage.
- `apps/api/test` — real API/PostgreSQL/R2 workflow and tenant-isolation tests.
- `compose.yaml` — local Nginx reverse proxy, PostgreSQL 17 with persistent volume, and service readiness checks.

## Stack

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, React Hook Form, Zod, Decimal.js, date-fns, Lucide, Recharts, NestJS 11, Swagger/OpenAPI, TypeORM, PostgreSQL 17, Argon2id, JWT access tokens, opaque rotating refresh tokens, and the AWS S3 SDK for Cloudflare R2.

## Local setup

1. Install Node.js 22+, pnpm 10+, Docker, and Docker Compose.
2. Copy `.env.example` to `.env.local`.
3. Set a strong `JWT_ACCESS_SECRET`, local database password, and the existing private R2 credentials. Do not prefix secrets with `NEXT_PUBLIC_`.
4. Install dependencies: `pnpm install`.
5. Add `127.0.0.1 www.tradeon.com` to `/etc/hosts` once on the host Mac.
6. Start the complete application: `docker compose up -d --build`. PostgreSQL starts first, the API applies pending migrations automatically, the web app starts after the API is healthy, and Nginx exposes the app on local port 80.
7. Visit <http://www.tradeon.com>. API health remains available at <http://localhost:3001/api/health>.

The Next.js container listens on port 3000 only inside the private Docker network. No host port 3000 is published, so it cannot conflict with other local projects. The reverse proxy publishes port 80 on the host for local and same-Wi-Fi access. Set `TRADEON_BIND_ADDRESS=127.0.0.1` before starting Compose if access should be restricted to the host again.

### Access from another device on the same Wi-Fi

Keep Docker running and open either `http://<host-lan-ip>` or `http://<host-local-name>.local` on the other device. On macOS, find these values with `ipconfig getifaddr en0` and `scutil --get LocalHostName`.

To use `http://www.tradeon.com` from every device, configure the Wi-Fi router's local DNS override so `www.tradeon.com` resolves to the host's LAN IP. A per-device hosts entry works as well on systems that support one. Do not add a router port-forward; this setup is intended only for a trusted local network. If a device cannot connect, allow incoming connections for Docker in the macOS firewall and confirm that the router's client/AP isolation feature is disabled.

### Rebuild one Docker service after code changes

When the Compose stack is already running, run the relevant command from the repository root:

```sh
# After changing the web app (src/)
docker compose up -d --build --no-deps web

# After changing the API (apps/api/)
docker compose up -d --build --no-deps api
```

Each command rebuilds and recreates only the selected service. The API command also runs pending migrations when its container starts.

### Login after starting Docker Compose

`docker compose up -d --build` does not create a default login. Open <http://www.tradeon.com/signup> to create an account with your own email and password (at least 10 characters), then sign in at <http://www.tradeon.com/login>.

For an optional **local demo account** with sample trades, run this once after Compose is healthy:

```sh
docker compose exec -e NODE_ENV=development -e 'SEED_PASSWORD=Trading-Journal-Demo-42!' api node apps/api/dist/database/seed.js
```

Then sign in with:

| Field | Demo value |
| --- | --- |
| Email (username) | `demo@trading-journal.local` |
| Password | `Trading-Journal-Demo-42!` |

The demo credentials apply when the seed creates a new demo account. The seed does not reset the password of an existing account. Use this fixed password only for local development.

For local development with hot reload, start PostgreSQL with `docker compose up -d postgres`, apply migrations with `pnpm db:migrate`, then run `pnpm dev`. The direct development web server uses port 3100 instead of port 3000.

The Compose default host port is `55433` to avoid common local PostgreSQL conflicts. Override `DATABASE_PORT` consistently if needed. PostgreSQL data is stored in the named `trading_journal_postgres` volume.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run web and API development servers |
| `pnpm dev:web` / `pnpm dev:api` | Run one service |
| `pnpm build:all` | Production-build web and API |
| `pnpm typecheck` | Check the Next.js application |
| `pnpm --dir apps/api typecheck` | Check the NestJS API |
| `pnpm lint` | Lint the repository |
| `pnpm test` | Web and API unit tests |
| `pnpm test:integration` | Real API, database, authorization, refresh, and R2 test |
| `pnpm test:e2e` | Browser workflow and visual smoke test |
| `pnpm db:migrate` / `pnpm db:revert` | Apply or revert TypeORM migrations |
| `pnpm db:migration:create` / `pnpm db:migration:generate` | Create migration files |
| `pnpm db:seed` | Idempotent, development-only representative data |
| `docker compose up -d --build` / `docker compose down` | Run or stop the complete application stack |

The seed creates `demo@trading-journal.local` only outside production. Its password is `SEED_PASSWORD`, or the development-only fallback shown above when that variable is unset. It contains multiple accounts, assets, directions, sessions, strategies, setups, wins, losses, breakeven trades, executions, reviews, psychology, and journals.

## Authentication and security

Passwords are normalized by email and hashed with Argon2id. Access JWTs last 15 minutes by default. Refresh tokens are high-entropy opaque values in an HttpOnly, SameSite=Lax cookie; only Argon2id hashes are stored. Refresh rotates the session and revokes the previous token. Logout revokes the presented session. Auth endpoints are rate-limited.

The browser never receives database or R2 credentials. Next.js stores the short-lived access token in an HttpOnly cookie and refreshes close to expiry; R2 secrets are server-only. Production requires HTTPS and a strong access-token secret. CORS accepts only configured web origins.

Accounts, trades, executions, strategies, setups, tags, attachments, journals, psychology, reviews, and imports are queried with authenticated ownership. The integration suite explicitly attempts cross-user reads, edits, deletes, child writes, signed URL creation, and R2 deletion.

## Private screenshot storage

`StorageService` isolates the object-store contract; `R2StorageService` implements it with `@aws-sdk/client-s3`. The bucket remains private. The database stores object keys and metadata, never binary content or permanent URLs.

Keys are generated after ownership validation:

`users/{userId}/trades/{tradeId}/attachments/{attachmentId}/{safe-random-filename}`

Uploads accept genuine PNG, JPEG, or WebP files up to 10 MB. The API checks MIME type, signature bytes, trade ownership, size, and attachment category. Reads use short-lived signed URLs; deletes remove both R2 data and metadata.

## Database and migrations

TypeORM always runs with `synchronize: false`. The initial migration creates UUID primary keys, foreign keys, numeric financial columns, checks, unique constraints, indexes, auth sessions, import jobs, and all journal domain tables. A clean database is reproduced only through migrations.

Prices, quantities, balances, P&L, fees, risk, and R values use PostgreSQL `NUMERIC`; the API and web calculation engines use Decimal.js. Display conversion to JavaScript numbers is limited to chart coordinates.

## Analytics formulas

Only closed trades with recorded net P&L enter performance metrics. Open and cancelled trades are excluded.

- Gross P&L: `(exit − entry) × closed quantity × direction sign`; multiple fills use quantity-weighted prices.
- Net P&L: gross P&L minus manual and execution fees.
- Risk: explicit risk amount, otherwise `abs(entry − stop) × quantity`.
- R multiple: net P&L divided by positive risk.
- Win/loss rate: positive or negative closed trades divided by all closed trades, including breakeven.
- Profit factor: gross profit divided by absolute gross loss; undefined without losses.
- Expectancy/average trade: net P&L divided by closed-trade count.
- Payoff ratio: average win divided by absolute average loss.
- Drawdown: running cumulative-P&L peak minus current cumulative P&L.
- Recovery factor: net P&L divided by maximum drawdown.
- Breakeven resets streaks. Missing or zero denominators render as unavailable.

Breakdowns cover account, instrument, asset class, direction, strategy, setup, session, weekday, hour, week, month, and year. Time-derived groups use the user's IANA timezone. Psychology results are descriptive, include sample size, and do not imply causation.

## CSV import and export

The UI performs upload, parse, preview, column mapping, and required-field checks. The API revalidates every row, returns row-level errors, verifies account ownership, preserves the required manual result fields, and commits valid batches transactionally. SHA-256 source fingerprints provide per-account duplicate protection. `ImportJob` records the outcome. The generic adapter boundary is ready for future broker-specific normalizers; no live broker integration is claimed.

Exports neutralize spreadsheet formula prefixes in text fields.

## Deployment notes

Build the services with `pnpm build:all` or the included production Dockerfiles. Run migrations before starting the API. Provide production database TLS settings appropriate to the host, HTTPS at the edge, a strong JWT secret, exact CORS origin, private R2 credentials, and `SWAGGER_ENABLED=false` unless protected documentation is intentional. Back up both PostgreSQL and the private R2 bucket.
