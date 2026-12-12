# Event Planner

Event Registration and Attendance System for CPE 334 (Theme 3). Organizers publish events with limited places; Participants register; Organizers view the roster.

Sprint 3 includes event publication, registration and cancellation, deadlines, safe capacity changes, organizer check-in, attendance reporting and CSV export. See the [release handoff](docs/sprints/sprint-3/release-handoff.md) for the deployed version, verification results and known limitations.

## Stack

React 18 + TypeScript + Vite (`client/`), Node + Express + TypeScript (`server/`), PostgreSQL 16 with Prisma 6, Vitest, Supertest, React Testing Library. Playwright end to end tests in `e2e/`.

This is an npm workspaces monorepo with one root `package-lock.json`. Run `npm ci` at the repository root. Dependency versions are pinned. Prisma 6 is retained for the documented schema/migration workflow; the root override pins its `deepmerge-ts` dependency to 8.0.2 to address GHSA-ggr8-5vv4-36mx.

## Prerequisites

Node.js 20.19+ (20.x), 22.12+ (22.x), or 24+; npm; Docker Desktop with Linux containers and Compose v2. Tested versions and actual results are in [foundation evidence](docs/evidence/sprint-1/issue2-foundation.md).

Local Compose provides PostgreSQL 16 for development and tests. The production image serves the React build and API on one origin; the release pipeline deploys it to Cloud Run with Cloud SQL. Default ports are 5433 (development DB), 5434 (test DB), 3000 (API) and 5173 (Vite).

## Setup

```bash
git clone https://github.com/Tell52/SE_GPRJ3.git
cd SE_GPRJ3
cp .env.example .env
cp server/.env.example server/.env
cp server/.env.test.example server/.env.test
```

`cp` also works in PowerShell; alternatively use `Copy-Item`. Before continuing, edit these local files:

- Root `.env`: set a non-placeholder `POSTGRES_PASSWORD`.
- `server/.env`: use that database password in `DATABASE_URL` and set your local `SEED_PASSWORD` (nonempty, not the placeholder, at most 72 UTF-8 bytes because bcrypt truncates longer input).
- `server/.env.test`: use the same database password but keep port **5434** and database **event_planner_test**; set a separate test `SEED_PASSWORD`.

For database passwords containing URL special characters, percent-encode the password in `DATABASE_URL`. If changing database ports, change both the root port setting and corresponding URL. Root `.env` configures Compose; server files configure the application/tests. All real `.env` files are ignored. Never put a database password in a client `VITE_*` variable.

From the repository root:

```bash
docker compose --profile test up -d --wait
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm run build
npm test
```

The Compose project `se-gprj3` creates separate `event_planner` and `event_planner_test` databases in separate containers/volumes; it does not use another project's database. `db:migrate` runs the committed Prisma migrations, including SQL CHECK constraints and the partial ACTIVE-registration unique index. Do not substitute `prisma db push`, which does not reproduce those custom constraints.

If PostgreSQL is already installed locally, create these dedicated databases and set the URLs accordingly. The tests only permit a loopback `event_planner_test` database with the `public` schema and reject a target matching development.

## Run

```bash
npm run dev:server            # terminal 1: API on http://127.0.0.1:3000
npm run dev:client            # terminal 2: UI on http://127.0.0.1:5173 (proxies /api)
```

For the compiled API, run `npm run build` then `npm start`. For the full local container release, configure the root `.env` with a local `POSTGRES_PASSWORD` and a synthetic-account `SEED_PASSWORD`, then run `docker compose --profile app up --build`. The migrate service applies migrations and seed, and the app serves UI and API at http://localhost:3000. Stop other listeners on port 3000 first. See the [deployment guide](docs/labs/lab-05/deployment.md) for Cloud Run.

## Test

```bash
npm test                         # server foundation/auth/events/registration, then client tests
npm test --workspace server       # builds API; guarded real PostgreSQL tests
npm test --workspace client       # auth, event, registration and roster UI tests
npm run test:e2e                 # builds the API, then the T-18 journey in Chrome at desktop and mobile
```

Server tests explicitly read `server/.env.test`; they reset **only the dedicated test database** before the integration suite. T-19 runs migrations and seed through the CLI, changes a password and an event, repeats seed, checks raw-SQL constraint failures, and starts/stops the compiled API twice while comparing all four tables. No disabled tests are used. Run test suites serially against a given test database.

`npm test` runs the server and client regression suites across all three sprints. `npm run test:e2e` runs desktop and mobile journeys, including persistence across API restart, cutoff handling, saved edits, cancellation, attendance and CSV, and Lab 6 regressions. Start the guarded test database and free ports 3000 and 5173 before running. Playwright uses installed Chrome by default. Set `JOURNEY_EVIDENCE_DIR` to a new absolute directory to capture fresh T-18 screenshots separately from the archived Sprint 1 evidence.

For F-04, run `node --import tsx e2e/scripts/issue6-smoke.mjs` after build and tests, serially with other database tests. It uses the same Chrome, ports and guarded test database requirements as the F-02 runner, saves desktop/mobile screenshots and direct API responses, and does not claim T-18 or human M-02 coverage. See [roster evidence](docs/evidence/sprint-1/issue6-roster.md).

## Build

```bash
npm run build
```

## Demo accounts

Seeded synthetic accounts (password is the `SEED_PASSWORD` you set locally): `organizer1@example.test`, `organizer2@example.test`, `participant1@example.test`, `participant2@example.test`, `participant3@example.test`.

The seed also creates one draft and one published event owned by organizer1, initially starting 30 days after the first seed. User upserts have empty updates; changing `SEED_PASSWORD` and reseeding does **not** change an existing account's password. Events have internal stable `seedKey` values so editing a title or date does not create duplicates on reseed. Existing event dates are not refreshed automatically. The seed stores no sessions or registrations.

## Persistence and stopping

`docker compose --profile test stop` stops both databases; `docker compose --profile test up -d --wait` starts them again with the same named volumes. `docker compose --profile test down` removes the containers but keeps volumes. Do not add `--volumes`/`-v` unless you intend to erase data. Changing `POSTGRES_PASSWORD` after initial creation does not change the existing PostgreSQL role password; update that role explicitly or use the existing local password.

## Review status

Work was developed from `sprint1` commit `28be4c5e6d105d9a24f7851d4ac9e2338b62fdef` on `feature/issue2-foundation`. The feature is submitted for a PR into `sprint1`; teammate review, M-01 and merge remain pending. An earlier direct push was reverted without rewriting history after the user clarified the intended PR workflow. This does not establish the issue's Definition of Done. See [execution evidence](docs/evidence/sprint-1/issue2-foundation.md).

## Documentation

| Part | File |
|---|---|
| A | [docs/srs.md](docs/srs.md) (includes assumptions and decisions) |
| B | [docs/features.md](docs/features.md), [docs/traceability.md](docs/traceability.md) |
| C | [docs/system-sds.md](docs/system-sds.md) |
| D | [docs/sprints/plan.md](docs/sprints/plan.md) |
| E | [specification.md](docs/sprints/sprint-1/specification.md), [api-spec.md](docs/sprints/sprint-1/api-spec.md), [ui-spec.md](docs/sprints/sprint-1/ui-spec.md), [tests.md](docs/sprints/sprint-1/tests.md) (includes Execution Results, Evidence Index, Known Limitations) |
| Sprint records | [reviewer.md](docs/sprints/sprint-1/reviewer.md) (includes Team Contributions, Process Evidence Index), [ai-use.md](docs/sprints/sprint-1/ai-use.md) |
| Index | [contracts.md](docs/sprints/sprint-1/contracts.md) (compatibility index only) |
| Evidence files | `docs/evidence/sprint-1/` (screenshots and logs) |

### Sprint 3 SYS-PERF benchmark (#75)

From the repository root, with dependencies installed and the local
`POSTGRES_PASSWORD` configured in the root `.env`, run:

```powershell
docker compose -p se-gprj3-perf -f compose.perf.yaml up -d --wait
npm.cmd run build
node --env-file=.env server/perf/run.mjs
docker compose -p se-gprj3-perf -f compose.perf.yaml stop
```

Start with a shell without an application `DATABASE_URL` override. The runner
accepts only the local perf connection (127.0.0.1:55435/event_planner_perf),
migrates it and replaces its synthetic rows each run. It hashes `SEED_PASSWORD`
once or generates a temporary account password when omitted. Run one benchmark
at a time with other workloads idle. The script starts its own production API
on an ephemeral loopback port, logs in before timing, and stops it on exit.

T-43 checks 1,000 returned items per response. T-44 checks successful bookings,
the final ACTIVE count and capacity. Each uses 500 measured requests at
concurrency 10, excluding 20 list and 10 registration warm-ups. Times in ms
cover send through full response body. Percentiles use nearest rank. A nonzero
exit indicates a failed check or setup error. Reports under
`docs/evidence/sprint-3/perf-<short-sha>.json` include run conditions and
outcomes. Repeated runs on one SHA get a timestamp suffix. Rebuild and rerun
on the assessed release commit to produce its own evidence.
