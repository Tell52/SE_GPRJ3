# Sprint 3 release handoff — #77

## Version and access

The deployed product verified on 12 December 2026 is main commit `cb11fa02873e30e0ad57d0b76ee866ac6b3e3b39`. Release PR #82 was approved by JeenoXD. The cloud pipeline deployed revision `s9084416c-00019-4bd`; UP2U redeployed the same commit as `s9084416c-00020-jxc` during independent acceptance. [Release PR](https://github.com/Tell52/SE_GPRJ3/pull/82) · [Deploy run](https://github.com/Tell52/SE_GPRJ3/actions/runs/48824713293) · [Live app](https://s9084416c-4d7hbszvwq-as.a.run.app)

The product tree is identical between that main SHA and Sprint 3 integration `3cb3c74`; PR #83 added the signed-off UAT evidence and updated the verification notes under docs. This handoff is a documentation and evidence change. On the next main release, record the new main SHA, serving revision and pipeline run; repeat the smoke and persistence checks and attach regression and performance results for that SHA.

## Engineering evidence

| Check | Observed result | Evidence |
|---|---|---|
| CI on deployed main SHA | 175 server, 70 client and 16 browser tests passed. Production and Docker builds passed. | [Run and step results](../../evidence/sprint-3/issue77/ci-cb11fa0.json), [CI logs](https://github.com/Tell52/SE_GPRJ3/actions/runs/48963515431) |
| Local production build | Built server and client from a clean checkout of the deployed SHA | [Build log](../../evidence/sprint-3/issue77/build-cb11fa0.txt) |
| Performance, T-43 / T-44 | PostgreSQL 16, 1,000 events, 20,000 initial ACTIVE registrations, concurrency 10. Event list p95 260.13 ms, registration p95 27.67 ms (target 500 ms each). Both operations passed 500/500; 20,510 ACTIVE afterwards, zero over capacity | [Run report](../../evidence/sprint-3/issue77/perf-cb11fa0.json) |
| Public smoke on GCP | API health, database readiness, web root and anonymous session check passed. The optional authenticated smoke step was skipped because smoke credentials were not configured | [Smoke output](../../evidence/sprint-3/issue77/cloud-smoke.txt) |
| Durable data after redeployment | On 12 Dec at 14:20 Bangkok time UP2U redeployed the same SHA. EN-020 verified that the participant's eight active receipts remained available after reload. See R-05 and EV-R2-R05-before/after | [Independent observations](uat-round2.md), [tester evidence](../../evidence/sprint-3/uat-round2/UP2U_UAT_Round2_Results_EN-020.pdf) |
| Rule and access checks | Duplicate check-in rejected (N-05); a second organizer could not open another owner's event/attendance and participants were denied organizer pages (N-07) | [UAT cases and outcomes](uat-round2.md), [requirements, tests and defects](verification.md) |

## Release history

| Stage | Delivery | Integration and release |
|---|---|---|
| Sprint 1 | Sessions, publish/discover events, register and retrieve own receipt, capacity and duplicate rules, owner roster | sprint1 into main in [#17](https://github.com/Tell52/SE_GPRJ3/pull/17), `3f60d7c` |
| Sprint 2 | Cancellation/re-registration, deadlines, safe edits and capacity changes, event cancellation | sprint2 into main in [#69](https://github.com/Tell52/SE_GPRJ3/pull/69), `fabd9e9` |
| Sprint 3 increment | On-site check-in | [#70](https://github.com/Tell52/SE_GPRJ3/pull/70) into sprint3, [#71](https://github.com/Tell52/SE_GPRJ3/pull/71) into main, `2c1eb1e` |
| Sprint 3 product | Ownership-scoped reports and CSV, performance improvement, integrated verification | [#79](https://github.com/Tell52/SE_GPRJ3/pull/79), [#80](https://github.com/Tell52/SE_GPRJ3/pull/80), [#82](https://github.com/Tell52/SE_GPRJ3/pull/82) into main, `cb11fa0` |
| Acceptance evidence | Independent round 2 results and revised requirement statuses | [#83](https://github.com/Tell52/SE_GPRJ3/pull/83) into sprint3, `3cb3c74` |

## Two reviewed work items and contributions

| Sprint / issue | Author, review and integration | Verification and release |
|---|---|---|
| Sprint 2 [#50](https://github.com/Tell52/SE_GPRJ3/issues/50), registration lifecycle contracts | Tell52 authored `sprint2-issue1`, reviewed commit `bbc0196`. JeenoXD approved the contracts and test cases 25 Nov in [#63](https://github.com/Tell52/SE_GPRJ3/pull/63#pullrequestreview-6058353656). The review did not itemize individual findings. Merged into sprint2 as `1e75308`. | AC-20 to AC-36 and corresponding test specifications; the later BR-08 cutoff decision is recorded separately in the [review record](../sprint-2/reviewer.md). Released via #69. |
| Sprint 3 [#72](https://github.com/Tell52/SE_GPRJ3/issues/72), reporting and performance contracts | JeenoXD authored `sprint3-issue1`, reviewed commit `54a7476`. Tell52's [10 Dec review](https://github.com/Tell52/SE_GPRJ3/pull/78#pullrequestreview-6280914350) specifically covered no-show timing, CSV/report consistency and separate endpoint p95 targets. Merged into sprint3 as `22076aa`. | AC-40 to AC-44 drove report and benchmark implementation in #79 and #80. Released via #82. |

Additional contributions: Tell52 authored the Sprint 1 owner roster (#15) and the Sprint 3 performance PR (#80). JeenoXD authored the attendance report/summary/CSV (#79) and the independent UAT handoff results (#83). EN-020 performed the independent acceptance tests.

AI use: Codex assisted with contract drafting, test and benchmark implementation, performance diagnosis, organizing verification evidence and preparing this handoff. The linked PRs identify human authors and reviewers. The round 2 observations and decision are attributed to the external testers. [Sprint 1 declaration](../sprint-1/ai-use.md) · [Sprint 2 declaration](../sprint-2/ai-use.md)

## Acceptance and operating instructions

EN-020 accepted with limitations: 13/14 cases passed, one minor failure (N-04 / F-R2-01). The cancelled receipt remains visible, but opening its event link shows “Event not found” (LIM-04). Other recorded limits include stale open pages until reload, emulated mobile coverage, check-in controls remaining visible after expiry, and limited p95 headroom on another laptop. Consult the [full register](verification.md) for impact and follow-up. Keep Cloud SQL running throughout grading; the earlier stopped instance caused DEP-01.

Use the root [README](../../../README.md) for dependencies, local environment examples, migrations, seed, build and test commands, and SYS-PERF reproduction. Use the [deployment guide](../../labs/lab-05/deployment.md) for pipeline configuration and revision checks. Hand out synthetic account credentials privately. Keep the assessed commit, repository and deployment available through grading.

## Cutover after peer review

1. Review the evidence PR from `sprint3-issue6` into `sprint3`, then review the release PR from `sprint3` into `main` with the handoff included. Record the merge SHA from the release PR.
2. Follow the main deployment workflow through image build, migration, rollout and smoke. Record its run URL, the SHA-tagged image digest, the revision receiving traffic and the public URL using the deployment guide. In case of DEP-01, check Cloud SQL availability before retrying.
3. Before a restart, have a seeded participant open an existing synthetic receipt and record its ID, status, registration time and event. Record the organizer roster count. After redeploying the same assessed version through the approved pipeline, reopen that receipt and roster and compare all values, identifying both revisions. Provide credentials only through the private course handoff.
4. From a clean checkout of the assessed SHA, run the README build, test, desktop/mobile E2E and SYS-PERF commands. Preserve fail/skip counts, p95 on each endpoint and any failed attempts; compare each p95 with 500 ms. Re-test any changed user journeys with the independent tester.
