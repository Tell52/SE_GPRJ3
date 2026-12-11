# Feature Inventory

| ID | Feature | Description | Requirements | Depends on | Sprint | Issue |
|---|---|---|---|---|---|---|
| F-01 | Authentication and access control | Login, current identity, logout with server side sessions and CSRF; backend role enforcement. | FR-01, NFR-01, NFR-02 | SYS-FOUND | 1 | #3 |
| F-02 | Event creation, publication and discovery | Organizer creates a draft, publishes it and lists own events; authenticated users discover published events. | FR-02, FR-03, BR-01, BR-05, BR-06, NFR-01 | F-01 | 1 | #4 |
| F-03 | Atomic registration and personal registrations | Participant registers under capacity and duplicate rules; lists and views own persisted registrations. | FR-04, FR-05, BR-02, BR-03, BR-04, BR-05, NFR-01, NFR-03, NFR-04 | F-01, F-02 | 1 | #5 |
| F-04 | Organizer roster | Owning Organizer views the registrations of their event. | FR-06, BR-05, NFR-01 | F-02, F-03 | 1 | #6 |
| F-05 | Registration cancellation | Participant cancels own registration; place is freed; re registration allowed. | FR-07, BR-07 | F-03 | 2 | #51 |
| F-06 | Registration deadline | Optional deadline set by the Organizer and enforced on registration. | FR-08, BR-08, BR-02 | F-03, F-07 | 2 | #53 |
| F-07 | Event editing and capacity change | Organizer edits own event and changes capacity within limits. | FR-09, BR-09 | F-02, F-03 | 2 | #52 |
| F-08 | Event cancellation | Organizer cancels own published event. | FR-10, BR-10 | F-02, F-03 | 2 | #54 |
| F-09 | Check in | Organizer checks in active registrations during the check in window. Implemented and tested for Deliverable 2 ([contract](sprints/sprint-3/contracts.md)). | FR-11, BR-11 | F-04 | 3 | #73 (PR #70, #71) |
| F-10 | Attendance reporting and summaries | Per event attendance report, summary across own events, CSV export. Implemented and tested ([contract and results](sprints/sprint-3/contracts.md#f-10-attendance-reporting-and-csv)). | FR-12, BR-12, BR-05, NFR-01 | F-09 | 3 | #74 |

See the [Sprint 2 contracts and test specifications](sprints/sprint-2/contracts.md) for #50 and the BR-08 deadline rule.

## System responsibilities

| ID | Responsibility | Requirements | Established | Verified | Issue |
|---|---|---|---|---|---|
| SYS-FOUND | Application foundation: client/server structure, versioned migrations, constraints, idempotent seed, environment configuration, README, local PostgreSQL Compose | NFR-03, NFR-06 | Sprint 1 | Sprint 1 (T-19, M-01); application Docker packaging and GCP in Lab 5 | #2 |
| SYS-UI | Shared UI shell and end to end journeys at desktop and mobile viewports, regression and persistence checks | NFR-01, NFR-03, NFR-04, NFR-05, NFR-06 | Sprint 1 | Sprint 1 (T-18, M-02); extended each sprint | #7 |
| SYS-PERF | Performance hardening: deterministic perf dataset and load script for event list and registration | NFR-07 | Sprint 3 | T-43, T-44 ([contract](sprints/sprint-3/contracts.md#sys-perf-nfr-07-performance)) | #75 |

## Version history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-03 | Initial inventory aligned with Issues #1 to #8 |
| 1.1 | 2026-11-05 | Reflect user-approved local PostgreSQL Compose in SYS-FOUND; defer application packaging. |
| 1.2 | 2026-12-10 | #72: Sprint 3 issue links for F-09, F-10 and SYS-PERF; F-10 and SYS-PERF specified. |
| 1.3 | 2026-12-10 | #74: F-10 implemented and tested. |
