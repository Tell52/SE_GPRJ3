# Requirements Traceability

Sprint 2 criteria and planned test inputs are in the [versioned feature contracts](sprints/sprint-2/contracts.md). Sprint 3 criteria, fixtures and thresholds are in the [Sprint 3 contracts](sprints/sprint-3/contracts.md).

## Requirements to features, sprints and verification

| Requirement | Feature / responsibility | Sprint | AC | Tests |
|---|---|---|---|---|
| FR-01 | F-01 | 1 | AC-01, AC-04, AC-18 | T-01, T-04, T-18 |
| FR-02 | F-02 | 1 | AC-05, AC-08, AC-18 | T-05, T-08, T-18 |
| FR-03 | F-02 | 1 | AC-07 | T-07 |
| FR-04 | F-03 | 1 | AC-10, AC-18 | T-10, T-18 |
| FR-05 | F-03 | 1 | AC-15, AC-18 | T-15, T-18 |
| FR-06 | F-04 | 1 | AC-16, AC-18 | T-16, T-18 |
| FR-07 | F-05 | 2 | AC-20–AC-23 | T-20–T-23 |
| FR-08 | F-06 | 2 | AC-24–AC-27 | T-24–T-27 |
| FR-09 | F-07 | 2 | AC-28–AC-32 | T-28–T-32 |
| FR-10 | F-08 | 2 | AC-33–AC-36 | T-33–T-36 |
| FR-11 | F-09 | 3 | AC-37, AC-38, AC-39 | T-37, T-38, T-39 |
| FR-12 | F-10 | 3 | AC-40, AC-41, AC-42 | T-40, T-41, T-42 |
| BR-01 | F-02 | 1 | AC-06 | T-06 |
| BR-02 | F-03 | 1 | AC-14 | T-14, T-14b |
| BR-02 | F-06 | 2 | AC-24, AC-26, AC-27 | T-24, T-26, T-27 |
| BR-03 | F-03 | 1 | AC-11 | T-11 |
| BR-04 | F-03 | 1 | AC-12, AC-13 | T-12, T-13 |
| BR-05 | F-02, F-03, F-04 | 1 | AC-09, AC-14, AC-15, AC-17 | T-09, T-14, T-15, T-17 |
| BR-06 | F-02 | 1 | AC-08 | T-08 |
| BR-07 | F-05 | 2 | AC-20–AC-23 | T-20–T-23 |
| BR-08 | F-06 | 2 | AC-24–AC-27 | T-24–T-27 |
| BR-09 | F-07 | 2 | AC-28–AC-32 | T-28–T-32 |
| BR-10 | F-08 | 2 | AC-33–AC-36 | T-33–T-36 |
| BR-11 | F-09 | 3 | AC-37, AC-38 | T-37, T-38 |
| BR-12 | F-10 | 3 | AC-40, AC-41 | T-40, T-41 |
| NFR-01 | F-01 to F-04, SYS-UI | 1 | AC-03, AC-07, AC-09, AC-14, AC-15, AC-17 | T-03, T-07, T-09, T-14, T-15, T-17 |
| NFR-02 | F-01 | 1 | AC-02, AC-03, AC-04 | T-02, T-03, T-04 |
| NFR-03 | F-03, SYS-FOUND, SYS-UI | 1 | AC-10, AC-15, AC-18, AC-19 | T-10, T-15, T-18, T-19 |
| NFR-04 | F-03, SYS-UI | 1 | AC-11, AC-13 | T-11, T-13 |
| NFR-05 | SYS-UI | 1 | AC-18 | T-18, M-02 |
| NFR-06 | SYS-FOUND, SYS-UI | 1 (deploy: Lab 5) | AC-19 | T-19, M-01 |
| NFR-07 | SYS-PERF | 3 | AC-43, AC-44 | T-43, T-44 |

## Sprint 1 AC to tests

| AC | Feature | Test | Level |
|---|---|---|---|
| AC-01 | F-01 | T-01 | API |
| AC-02 | F-01 | T-02 | Unit + API |
| AC-03 | F-01 | T-03 | API |
| AC-04 | F-01 | T-04 | API + UI |
| AC-05 | F-02 | T-05 | API + UI |
| AC-06 | F-02 | T-06 | Unit + API |
| AC-07 | F-02 | T-07 | API |
| AC-08 | F-02 | T-08 | API |
| AC-09 | F-02 | T-09 | API |
| AC-10 | F-03 | T-10 | API |
| AC-11 | F-03 | T-11 | API (concurrent) |
| AC-12 | F-03 | T-12 | Unit + API (TDD) |
| AC-13 | F-03 | T-13 | API (concurrent) |
| AC-14 | F-03 | T-14, T-14b | API, Unit, UI |
| AC-15 | F-03 | T-15 | API |
| AC-16 | F-04 | T-16 | API + UI |
| AC-17 | F-04 | T-17 | API |
| AC-18 | SYS-UI | T-18, M-02 | E2E + manual |
| AC-19 | SYS-FOUND | T-19, M-01 | Integration + manual |
| AC-37 | F-09 | T-37 | Unit + API (TDD) |
| AC-38 | F-09 | T-38 | Unit + API (concurrent) |
| AC-39 | F-09 | T-39 | API |
| AC-40 | F-10 | T-40 | Unit + API + UI |
| AC-41 | F-10 | T-41 | API + export |
| AC-42 | F-10 | T-42 | API |
| AC-43 | SYS-PERF | T-43 | HTTP load, [script](../server/perf/run.mjs). Public list p95 822.05 ms [before](evidence/sprint-3/perf-9f8e6db.json), 203.04 ms [after](evidence/sprint-3/perf-9f8e6db-1796920668754.json). 500/500 valid. |
| AC-44 | SYS-PERF | T-44 | HTTP load and SQL post-check. Registration p95 19.51 ms [after](evidence/sprint-3/perf-9f8e6db-1796920668754.json). 500/500 created, 20,510 ACTIVE, zero over capacity. |

Execution results (test file and name, result, tested commit) are recorded in the Execution Results section of [tests.md](sprints/sprint-1/tests.md).

## Coverage gaps

Every baseline FR, BR and NFR is allocated to a feature or responsibility and a sprint. Sprint 2 is verified. Sprint 3 has F-09 and F-10 verified. Both SYS-PERF checks passed locally on the issue #75 working tree based on `9f8e6db`. Rerun on the assessed release SHA for final sign-off.

## Approved changes

| Date | Change | Reason | Approved by |
|---|---|---|---|
| 2026-11-06 | AC-07/T-07 permit only caller-owned myRegistration summary in participant detail; field limits remain as documented. | Resolve wording conflict with API contract for F-02. | Tell52 during #4 (DEC-13); JeenoXD review pending |

## Version history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-03 | Initial traceability aligned with Issues #1 to #8 |
| 1.1 | 2026-11-06 | Record approved F-02 clarification; AC-05 to AC-09 execution links are in tests.md and issue4-events.md. |
| 1.2 | 2026-12-10 | #72: FR-12, BR-12 and NFR-07 mapped to AC-40 to AC-44 and T-40 to T-44. |
| 1.3 | 2026-12-10 | #74: AC-40 to AC-42 verified (results in the Sprint 3 contract). |
