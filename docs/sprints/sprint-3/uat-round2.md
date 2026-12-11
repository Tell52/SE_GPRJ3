# Event Planner UAT round 2 (final): handoff and results sheet (#76)

Independent acceptance of the integrated product after Sprints 2 and 3. Round 1 (Lab 6, EN-020, 22 to 23 Nov, revisions 00012 to 00014) passed 13 of 13 cases with findings #45 and #46, both fixed and retested.

| Item | Value |
|---|---|
| Product team | UP2U: Chutipon Homsuwan (67070503463), Napat Tantipibulsap (67070503411) |
| Tester | Independent tester from another team (planned: EN-020, who ran round 1). Not a member of UP2U. |
| URL | https://s9084416c-4d7hbszvwq-as.a.run.app |
| Revision and commit under test | filled in by the product team before the session (release candidate on `main`) |
| Accounts | ORG-1, ORG-2, P-1, P-2, P-3. Passwords are handed over privately and never written here, in Git or in screenshots. |
| Time zone | Asia/Bangkok (UTC+7). All times on screen are Bangkok time. |
| Browsers | Any two desktop browsers (two users acting together need separate browsers or profiles). Mobile checks use Chrome device toolbar at 390x844. |
| Evidence | One screenshot per result step, named `EV-R2-<case>-<letter>`. |

Result values: PASS (actual matches expected), FAIL (it does not; raise a finding with steps), BLOCKED (cannot run; say why). Record anything odd as an observation even when the case passes.

## Cases

Times are relative to when the tester starts the case. "Event" titles start with the case ID so the product team can find them.

### Retests from round 1 (behaviour touched by Sprints 2 and 3)

| Case | Round 1 | Steps | Expected |
|---|---|---|---|
| R-01 | UAT-S1-01, #45 | ORG-1 creates "R-01 Workshop", capacity 2, start tomorrow 14:00 to 16:00, saves, publishes, reloads. P-1 registers. ORG-1 opens the event. | Draft then Published; after reload Published with no stale "saved as draft" message. P-1 gets a receipt, Active. ORG-1 sees roster 1 of 2 with a Check in column and an Attendance panel: Registered 1, Checked in 0, Not checked in yet 1, Cancelled registrations 0. |
| R-03 | UAT-S1-03 | "R-03 Last Place", capacity 1. P-2 registers. P-1, on a page opened earlier, clicks Register. Then P-2 registers again from a second tab. | P-2 Active. P-1 gets "Sorry, this event just filled up." and no registration. Second tab gives "You are already registered for this event." Roster 1 of 1. |
| R-04 | UAT-S1-04, S1-11 | P-1 types `/organizer/events`, `/organizer/attendance` and P-2's receipt URL. ORG-2 opens ORG-1's event URL and `/registrations`. Signed out, open `/organizer/attendance`. | Access denied for P-1 on organizer pages; "Registration not found" for the other receipt; ORG-2 gets "Event not found" with no roster or attendance and Access denied on `/registrations`; signed out shows the login page. Nothing of ORG-1's data is shown. |
| R-05 | UAT-S1-05 | Note P-1's receipt number and ORG-1's roster and attendance counts. Ask the product team to restart the service; reload both after the restart. Log out, press Back, reload. | Same receipt number, status and time; same roster and counts after the restart. After logout, Back and reload show the login page only. |
| R-10 | UAT-S1-10 (rule changed by #49) | ORG-1 publishes "R-10 Closing" starting in 70 minutes. P-3 opens it. Wait until 59 minutes before start and click Register on the open page. | Registration is open until 60 minutes before start. At 59 minutes before start: "Registration for this event is closed.", no receipt; after reload there is no Register button. (Round 1 closed at start; #49 moved it to start − 60 min.) |
| R-12 | UAT-S1-12 | "R-12 Double Click" draft open in two tabs; publish in tab 1, then tab 2. P-2 double-clicks Register. | Tab 2: "Only a draft event that has not started can be published."; published once. One receipt only, listed once, roster 1 row. |
| R-13 | UAT-S1-13, #46 | At 390x844 and 1440x900 open: login, My events (with a 120-character title), event page with roster and Attendance panel, Attendance summary, Events, My registrations, a receipt. | No horizontal scroll at either size; long titles wrap; status badges whole; buttons and labels visible. |

Not repeated: UAT-S1-02, S1-06, S1-07, S1-08 and S1-09 (validation and login). That code is unchanged since round 1 apart from reuse in the edit form, which N-03 covers, and the automated tests T-01 and T-05 to T-06 still pass.

### New features (Sprints 2 and 3)

| Case | Feature | Steps | Expected |
|---|---|---|---|
| N-01 | F-05 participant cancellation | ORG-1 publishes "N-01 Cancel", capacity 1, start tomorrow. P-1 registers, opens the receipt, cancels and confirms, reloads. P-1 registers again. | Receipt shows Cancelled after reload with no Cancel action; the place is free; the new registration has a new receipt number and is Active. |
| N-02 | F-06 deadline | ORG-1 publishes "N-02 Deadline" starting tomorrow with a registration deadline 10 minutes from now. P-2 registers. After the deadline P-3 opens the event. ORG-1 clears the deadline. | Before the deadline P-2 registers. After it, P-3 sees registration closed and no Register; P-2's receipt is unchanged. After clearing, registration is open again for P-3 (the start − 60 min rule still applies). |
| N-03 | F-07 edit | ORG-1 edits "N-03 Edit" (capacity 3, two Active registrations): change title and location, save, reload. Set capacity 1, then 2. Try an empty title. | Saved values shown after reload. Capacity 1 rejected because two places are taken; 2 is saved. Empty title rejected with the field message; nothing else changed. |
| N-04 | F-08 event cancellation | ORG-1 cancels "N-04 Cancel Event" (one Active registration by P-1) and confirms. P-1 opens the receipt and the event. P-2 tries to register. | Event shows Cancelled for both roles; P-1's receipt reads cancelled by organizer; no Register for P-2; the event leaves the Events list. |
| N-05 | F-09 check-in | ORG-1 publishes "N-05 Check-in" starting in 65 minutes and ending 5 minutes after start. P-1 and P-2 register straight away. Before 60 minutes to start, ORG-1 tries Check in. When the window opens (60 minutes before start) ORG-1 checks in P-1, reloads, and checks in P-1 again from a second tab opened earlier. | Before the window: the check-in is rejected with a message, nothing saved. In the window: P-1 shows a Bangkok check-in time that stays after reload; the second tab is rejected as already checked in. P-2 stays not checked in. |
| N-06 | F-10 attendance and CSV | Continue with N-05. Before the end ORG-1 reads the Attendance panel. After the event end, reload it. Open My events, Attendance summary, Download CSV, open the file in Excel or Google Sheets. | Before end: Registered 2, Checked in 1, Not checked in yet 1. After end: No-shows 1. Summary lists ORG-1's published and cancelled events (no drafts) with a totals row; the CSV opens with one row per event and the same numbers; titles with commas, quotes or Thai text are intact. |
| N-07 | F-09, F-10 access | ORG-2 opens ORG-1's N-05 event URL and `/organizer/attendance`. P-1 opens `/organizer/attendance`. | ORG-2: "Event not found" for ORG-1's event; ORG-2's summary shows only ORG-2's events. P-1: Access denied. |

## Results sheet (filled in by the tester)

| Case | Tester | Date and time | Revision | Inputs used | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|---|
| R-01 | | | | | | | |
| R-03 | | | | | | | |
| R-04 | | | | | | | |
| R-05 | | | | | | | |
| R-10 | | | | | | | |
| R-12 | | | | | | | |
| R-13 | | | | | | | |
| N-01 | | | | | | | |
| N-02 | | | | | | | |
| N-03 | | | | | | | |
| N-04 | | | | | | | |
| N-05 | | | | | | | |
| N-06 | | | | | | | |
| N-07 | | | | | | | |

Findings (one GitHub issue each, label `uat`): ID, severity, case, steps, expected, actual, evidence, retest result.

Decision by the tester: Accepted / Accepted with limitations / Not accepted, with date and name.

## Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-11 | #76: round 2 handoff, 7 retests and 7 new cases, blank results sheet. |
