# Sprint 3 contracts (v0.5)

Baseline: Deliverable 2 release on main `2c1eb1e` (PR #71, revision `s9084416c-00017-sgr`), which already contains F-09. IDs continue AC-01 to AC-39 and T-01 to T-39.
Status: F-09 implemented and released; F-10 implemented and tested on `sprint3-issue3` (#74); SYS-PERF specified.

| Issue | Scope | Contract | AC and tests |
|---|---|---|---|
| #72 | Contracts and verification targets | this file | |
| #73 | F-09 check-in | [F-09](#f-09-on-site-check-in) | AC-37 to AC-39, T-37 to T-39 |
| #74 | F-10 attendance, summary and CSV | [F-10](#f-10-attendance-reporting-and-csv) | AC-40 to AC-42, T-40 to T-42 |
| #75 | SYS-PERF, NFR-07 | [SYS-PERF](#sys-perf-nfr-07-performance) | AC-43, AC-44, T-43, T-44 |
| #76, #77 | Final verification and release | uses every row above on the final commit | |

## F-09 On-site check-in

FR-11, BR-11, BR-05, NFR-01, NFR-03; extends F-04 roster. From the roster of an owned event the organizer checks in an ACTIVE registration.

**API.** `POST /api/registrations/:id/check-in`, no body, Organizer role, CSRF. Returns 200 with the roster item `{ id, status, registeredAt, checkedInAt, participant }`. Lock the event row FOR UPDATE (the same lock as bookings, edits and event cancellation), then re-read and decide in this order:

| Check | Response |
|---|---|
| Registration missing, or its event not owned by the caller | 404 `NOT_FOUND` |
| Event not PUBLISHED, or registration not ACTIVE | 409 `INVALID_STATE` |
| Already checked in | 409 `ALREADY_CHECKED_IN` |
| Server time before start − 1 h, or at or after end (half-open window) | 409 `CHECK_IN_CLOSED` |
| Otherwise | 200, `checkedInAt` = server time |

Participant 403 `FORBIDDEN`, no session 401, missing CSRF 403 `CSRF_INVALID`. A rejection writes nothing.

**Data.** Nullable `Registration.checkedInAt` (timestamptz). Existing rows read null. The roster returns `checkedInAt` for every row.

**UI.** Roster gains a Checked in column. An ACTIVE row without a check-in shows "Check in"; after success it shows the saved Bangkok time, and a reload shows the same. A rejection is shown above the table and the roster reloads.

| AC | Test and level | Setup and input | Expected |
|---|---|---|---|
| AC-37 Check in within the window | T-37 unit + PostgreSQL API | ACTIVE row on a published event. Server time at start − 1 h − 1 ms, start − 1 h, end − 1 ms, end (fresh fixture each). | 409 CHECK_IN_CLOSED, 200, 200, 409 CHECK_IN_CLOSED. Saved `checkedInAt` equals server time and survives a roster reload. |
| AC-38 Once, ACTIVE only | T-38 PostgreSQL API | Two concurrent check-ins of one receipt; a participant-cancelled receipt; a receipt on an organizer-cancelled event. | Exactly one 200 and one 409 ALREADY_CHECKED_IN, one timestamp. Both cancelled cases 409 INVALID_STATE, no timestamp. |
| AC-39 Owner only | T-39 API | Other organizer, participant, anonymous, owner without CSRF. | 404, 403, 401, 403. No timestamp written. |

Done when T-37 to T-39 pass, the roster shows the saved time after reload, the PR is reviewed and the change is on main and deployed.

### F-09 execution results

Local run on Windows, PostgreSQL 16 test database (Docker), Vitest 4.1.12, Playwright. Evidence: `docs/evidence/sprint-3/f09-*`.

| Run | Commit | Result |
|---|---|---|
| RED server `npm test --workspace server` | RED commit (before implementation) | 11 failed, 143 passed. Failures: 8 check-in API tests (403, no route yet, the request reached the participant-only router), 2 unit tests, T-16 (no `checkedInAt`). |
| RED client `npm test --workspace client` | RED commit | 2 failed (no Check in action), 58 passed |
| GREEN server | implementation commit | 154 passed, 0 failed, 0 skipped |
| GREEN client | implementation commit | 60 passed |
| GREEN e2e `npm run test:e2e` | implementation commit | 14 passed (desktop and mobile; Sprint 1 journey and Sprint 2 journeys) |

| AC | Test file | Observed |
|---|---|---|
| AC-37 | `server/tests/api/check-in.test.ts` T-37, `server/tests/unit/check-in-rules.test.ts`, `client/tests/CheckIn.test.tsx` | start − 1 h − 1 ms 409 CHECK_IN_CLOSED; start − 1 h 200; end − 1 ms 200; end 409. The saved `checkedInAt` equalled server time and reappeared in the roster. |
| AC-38 | `check-in.test.ts` T-38 | Two concurrent check-ins: one 200, one 409 ALREADY_CHECKED_IN, one stored timestamp. Participant-cancelled receipt and organizer-cancelled event: 409 INVALID_STATE, no timestamp. |
| AC-39 | `check-in.test.ts` T-39 | Other organizer 404, participant 403, anonymous 401, owner without CSRF 403, missing id 404; no timestamp written. |

Changed existing test: T-16 (`server/tests/api/roster.test.ts`) asserts the exact roster fields, so its expectation gained `checkedInAt: null` in the RED commit, because this contract adds the field. No other test was edited, skipped or removed.

## F-10 Attendance reporting and CSV

FR-12, BR-12, BR-05, NFR-01; uses F-09 `checkedInAt`. Read only: no new table, no stored totals, no CSRF (GET only). Every number comes from one aggregation over the event's registrations, evaluated at one server time `now` per request.

**Counting rules (BR-12, DEC-14).**

| Field | Counts |
|---|---|
| `registered` | ACTIVE registrations |
| `checkedIn` | ACTIVE with `checkedInAt` set |
| `noShow` | ACTIVE without `checkedInAt`, only when `now` ≥ `endsAt`; otherwise 0 |
| `pending` | ACTIVE without `checkedInAt`, only when `now` < `endsAt`; otherwise 0 |
| `cancelled` | CANCELLED registrations (by participant or organizer), including one checked in before it was cancelled |

`registered = checkedIn + noShow + pending` always holds. `ended` is `now` ≥ `endsAt`, the same half-open end as the F-09 window, so a registration is never both open for check-in and a no-show.

**API.** All require a session.

| Method and path | Who | Response |
|---|---|---|
| `GET /api/events/:id/attendance` | owning Organizer, any status of own event | 200 report item |
| `GET /api/attendance/summary` | Organizer | 200 `{ serverTime, items: [report item], totals }` |
| `GET /api/attendance/summary.csv` | Organizer | 200 CSV of the same items |

Report item: `{ eventId, title, status, startsAt, endsAt, ended, registered, checkedIn, noShow, pending, cancelled }`; the single event report also carries `serverTime`. Summary items are the caller's own events with status PUBLISHED or CANCELLED (drafts have no registrations and are left out), ordered by `startsAt` then `id`. `totals` is `{ events, registered, checkedIn, noShow, pending, cancelled }`, the sums of the items.

Errors: no session 401 `UNAUTHENTICATED`; Participant 403 `FORBIDDEN` on all three; missing event or another Organizer's event 404 `NOT_FOUND` (DEC-10). Another Organizer's summary simply contains only their own events.

**CSV format.** UTF-8 with a byte order mark (so Excel shows Thai titles), CRLF line ends, RFC 4180 quoting: a field containing a comma, double quote, CR or LF is wrapped in double quotes and inner quotes are doubled. Header row, then one row per summary item in the same order:

`event_id,title,status,starts_at,ends_at,registered,checked_in,no_show,pending,cancelled`

Times are ISO 8601 UTC as in the JSON. Formula guard: a title starting with `=`, `+`, `-`, `@`, tab or CR is prefixed with `'` before quoting. No totals row. Headers: `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="attendance-summary.csv"`, `Cache-Control: no-store`. With no events the file is the header row only.

**UI.** Organizer event page of a PUBLISHED or CANCELLED event: an Attendance panel above the roster with Registered, Checked in, Cancelled registrations, and either "Not checked in yet" (before end) or "No-shows" (after end); it refreshes after a check-in. Drafts show no panel. My events links to an Attendance summary page (`/organizer/attendance`): a table (title, start in Bangkok time, status, the counts) with a totals row and a "Download CSV" link to the CSV endpoint. Loading, empty ("No published events yet") and error states as in Sprint 1. The summary has its own page so the existing My events table and its tests stay unchanged.

| AC | Test and level | Setup and input | Expected |
|---|---|---|---|
| AC-40 Event report and end boundary | T-40 unit + PostgreSQL API + UI | Published event of O: one ACTIVE checked in, two ACTIVE not checked in, one cancelled by the participant, one checked in then cancelled. Report read at server time end − 1 ms and at end. Separate event of O with two ACTIVE rows, then cancelled (F-08). | At end − 1 ms: registered 3, checkedIn 1, pending 2, noShow 0, cancelled 2, ended false. At end: noShow 2, pending 0, ended true, other counts unchanged. Cancelled event: registered 0, cancelled 2. The panel shows the same numbers. |
| AC-41 Summary and CSV agree | T-41 PostgreSQL API + export | O owns E1 (the ended event above, title `=SUM(1)`), E2 (upcoming, one ACTIVE, title `Workshop, "Intro" & more`), E3 (cancelled) and draft D. Q owns E4. | Summary for O lists E1, E2, E3 in start order, not D or E4; totals equal the sums. The CSV starts with the BOM and header, parses with an RFC 4180 parser into the same rows and numbers, E2's title round-trips exactly and E1's reads `'=SUM(1)`. Content type and file name as above. |
| AC-42 Owner only, read only | T-42 PostgreSQL API | Anonymous, Participant, Q on O's event, missing id, Q's own summary and CSV. | 401, 403 (all three endpoints), 404, 404; Q sees only E4. Registration and event row counts and values are identical before and after every request. |

Done when T-40 to T-42 pass with RED before GREEN, the panel and summary work at both viewports in the e2e run, the PR is reviewed and the change is on main and deployed.

### F-10 execution results

Local run on Windows, PostgreSQL 16 test database (Docker), Vitest 4.1.12, Playwright (Chromium). Evidence: `docs/evidence/sprint-3/f10-*`.

| Run | Commit | Result |
|---|---|---|
| RED server `npm test --workspace server` | RED commit (before implementation) | 7 failed, 154 passed; 2 test files failed. The 7 attendance API tests got 404 (no routes yet, so the participant check also got 404 instead of 403); `tests/unit/attendance.test.ts` could not load `attendance-rules.js`. |
| RED client `npm test --workspace client` | RED commit | 8 failed, 62 passed. No Attendance panel, no summary link, `/organizer/attendance` showed Page not found. The two "no panel" guard tests passed, as expected. |
| GREEN server | implementation commit | 175 passed, 0 failed, 0 skipped (17 files; 7 new API and 14 new unit tests) |
| GREEN client | implementation commit | 70 passed |
| GREEN e2e `npm run test:e2e` | implementation commit | 16 passed (desktop and mobile; new `f10-attendance.spec.ts` plus every Sprint 1 and 2 journey) |

| AC | Test file | Observed |
|---|---|---|
| AC-40 | `server/tests/api/attendance.test.ts` T-40, `server/tests/unit/attendance.test.ts`, `client/tests/Attendance.test.tsx` | At end − 1 ms: registered 3, checkedIn 1, pending 2, noShow 0, cancelled 2 (the checked-in then cancelled row counts as cancelled, DEC-14). At end: noShow 2, pending 0. Cancelled event: registered 0, cancelled 2. The panel shows the same counts and reloads after a check-in. |
| AC-41 | `attendance.test.ts` T-41, unit CSV tests, `e2e/tests/f10-attendance.spec.ts` | Summary lists O's events in start order without the draft or Q's event; totals match. CSV has BOM, header and CRLF, parses with an independent RFC 4180 reader into the same rows; `Workshop, "Intro" & more` round-trips and `=SUM(1)` reads `'=SUM(1)`. No events gives header only. |
| AC-42 | `attendance.test.ts` T-42 | Anonymous 401 and participant 403 on all three endpoints; Q on O's event 404; missing id 404; Q's summary and CSV hold only Q's event; event and registration rows identical before and after. |

No existing test was edited, skipped or removed.

## SYS-PERF NFR-07 performance

NFR-07: event list and registration requests respond within 500 ms at p95 with 1,000 events and 20,000 registrations seeded locally. Measured on the integrated product and rerun on the assessed final commit.

**Dataset.** A deterministic perf seed writes only to a separate local database whose name is `event_planner_perf` and refuses any other `DATABASE_URL`. It never touches the development, test or cloud databases.

| Data | Amount |
|---|---|
| Organizers | 10 |
| Seed participants | 2,000 |
| Bench participants | 50, no registrations before the run |
| Warm-up participant | 1 |
| Events | 1,000, all PUBLISHED, 100 per organizer, starting 2 to 60 days after the seed run, 2 hours long, capacity 50, no deadline |
| Registrations | 20,000 ACTIVE: each seed participant holds 10 on distinct events, each event holds 20 |

All accounts share one bcrypt hash of `SEED_PASSWORD`, computed once (cost 12 per account would take minutes and is not what is measured). The seed prints the counts it wrote and fails if they differ from the table.

**Run conditions.** Server from `npm run build` started with `NODE_ENV=production` on localhost, PostgreSQL 16 in the project's Docker container, load script on the same machine, no other heavy programs. The report records commit SHA, OS, CPU, RAM, Node and PostgreSQL versions and the date.

**Timing method.** A Node load script logs in before timing starts (login is not measured) and measures each request from send to complete response body with `performance.now()`, concurrency 10.

| Operation | Warm-up (discarded) | Measured requests | Expected status |
|---|---|---|---|
| Event list: `GET /api/events` as a seed participant | 20 | 500 | 200, 1,000 items |
| Registration: `POST /api/events/:id/registrations` with CSRF | 10 by the warm-up participant | 500: each bench participant registers for 10 distinct events, every pair unique, capacity left on each event | 201 |

p95 is the nearest rank value: sort the measured durations and take the one at position ceil(0.95 × n). The script also reports count, status counts, min, p50, p99 and max, and writes them to `docs/evidence/sprint-3/perf-<short sha>.json`.

| AC | Test | Pass when |
|---|---|---|
| AC-43 Event list latency | T-43 load script | p95 ≤ 500 ms and all 500 responses are 200 with 1,000 items |
| AC-44 Registration latency | T-44 load script | p95 ≤ 500 ms and all 500 responses are 201; afterwards the event holds 20,000 + 510 ACTIVE registrations and none exceeds capacity |

A failed run is recorded as is. Any fix (for example an index or a query change) goes on its own commit with the before and after numbers, and a change to the API shape needs a contract revision first. Done when both pass on the final assessed commit and the evidence file is committed.

## Revision history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-11-28 | F-09 and F-10 contracts from the Deliverable 2 draft; F-09 error codes and check order fixed before implementation. For teammate review before the F-09 tests and code. |
| 0.2 | 2026-11-28 | F-09 execution results and the T-16 field change recorded. |
| 0.3 | 2026-12-10 | #72: issue map; F-10 counting rules, endpoints, CSV format, UI and AC-40 to AC-42 fixtures in detail; DEC-14 for cancellation after check-in; SYS-PERF dataset, run conditions, timing method and AC-43, AC-44. For teammate review before the #74 and #75 tests and code. |
| 0.4 | 2026-12-10 | #74, before the tests: the attendance summary moves to its own page linked from My events; the panel shows only for published and cancelled events. API, counts and CSV unchanged. |
| 0.5 | 2026-12-10 | F-10 execution results (RED, GREEN, e2e) recorded. |
