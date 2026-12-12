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

Transferred from the tester's signed results: [UP2U_UAT_Round2_Results_EN-020.pdf](../../evidence/sprint-3/uat-round2/UP2U_UAT_Round2_Results_EN-020.pdf) (12 Dec 2026, 12:33 to 14:22, 19 pages with screenshots). The tester's report states that steps from 13:35 were executed by an AI agent under the supervision of Thanyagorn (EN-020).

| Case | Tester | Date and time | Revision | Inputs used | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|---|
| R-01 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec 12:33 to 13:45 | 00019-4bd (R-05 after restart: 00020-jxc) | R-01 Workshop cap 2; P-1 | Published after reload with no stale message (#45 fixed); receipt 14 Active; roster 1 of 2; attendance 1/0/1/0 | PASS | EV-R2-R-01-a to d |
| R-03 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec | 00019-4bd (R-05 after restart: 00020-jxc) | R-03 Last Place cap 1; P-1, P-2 | P-2 receipt 19; P-1 old page "Sorry, this event just filled up.", no receipt; second tab "You are already registered for this event."; roster 1 of 1 | PASS | EV-R2-R-03-a to c |
| R-04 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec 13:45 to 14:02 | 00019-4bd (R-05 after restart: 00020-jxc) | URLs as P-1, ORG-2, signed out | Signed out goes to login; P-1 Access denied on organizer pages; P-2 receipt "Registration not found"; ORG-2 "Event not found" for ORG-1 events 22, 23 and Access denied on /registrations | PASS | log |
| R-05 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec 14:21 | 00019-4bd (R-05 after restart: 00020-jxc) | P-2 My registrations (8 Active), ORG-1 attendance CSV | Service restarted by UP2U (redeploy of cb11fa0 to revision 00020-jxc, 14:20); same 8 rows and receipts after reload; logout then /registrations redirects to login | PASS | EV-R2-R05-before, after, logout |
| R-10 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec 12:55 | 00019-4bd (R-05 after restart: 00020-jxc) | R-10 Closing (closes 12:55), P-3 on an older tab | "Registration for this event is closed.", nothing stored, 5 places left | PASS | EV-R2-R-10 |
| R-12 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec | 00019-4bd (R-05 after restart: 00020-jxc) | two publish tabs; P-2 double click | "Only a draft event that has not started can be published.", published once; one registration #20, roster 1 of 3 | PASS | EV-R2-R-12-b |
| R-13 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec | 00019-4bd (R-05 after restart: 00020-jxc) | 390x844 and 1440x900, organizer and participant pages | Long titles wrap, tables become cards, no horizontal scroll | PASS | EV-R2-R-13-a to i |
| N-01 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec 13:41 to 13:47 | 00019-4bd (R-05 after restart: 00020-jxc) | N-01 Cancel, P-1 | Receipt 15 cancelled ("Cancelled by participant"), place freed, new receipt 16 Active | PASS | log |
| N-02 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec 12:52 | 00019-4bd (R-05 after restart: 00020-jxc) | deadline 12:52, P-2, P-3 | After deadline P-3 sees registration closed, P-2 still Active; after clearing, P-3 registers (13) | PASS | EV-R2-N-02-* |
| N-03 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec | 00019-4bd (R-05 after restart: 00020-jxc) | event with 2 Active registrations | Rename and Room 303 saved; capacity 1 rejected ("Capacity cannot be lower than the 2 active registrations."); capacity 2 saved; empty title rejected; kept after reload | PASS | EV-R2-N-03-setup, log |
| N-04 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec | 00019-4bd (R-05 after restart: 00020-jxc) | event 30 with registration 18 (P-1) | Organizer view Cancelled, removed from public list, registration 18 "Cancelled by organizer"; but P-1 and P-2 opening /events/30 get "Event not found" instead of a page showing Cancelled | FAIL (minor), F-R2-01 | EV-R2-N-04-b to d |
| N-05 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec 12:51 | 00019-4bd (R-05 after restart: 00020-jxc) | check-in of P-1 | Before the window rejected; checked in at 12:51, attendance 2/1/1/0 after reload; second tab "This participant is already checked in." | PASS | EV-R2-N-05-* |
| N-06 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec | 00019-4bd (R-05 after restart: 00020-jxc) | attendance panel, summary, CSV | Before end 2/1/1/0, after end No-shows 1; summary only published and cancelled events, Total 24; CSV 24 rows, N-05 row 2/1/1/0/0, N-04 row CANCELLED | PASS | EV-R2-N06-csv |
| N-07 | EN-020 (Thanyagorn, Thanaporn) | 12 Dec 14:02 | 00019-4bd (R-05 after restart: 00020-jxc) | ORG-2, P-1 | ORG-2 sees only own events and cannot open ORG-1 events or attendance; P-1 denied on organizer pages | PASS | log |

Findings (one GitHub issue each, label `uat`): ID, severity, case, steps, expected, actual, evidence, retest result.

| ID | Case | Severity | Finding | Product team response |
|---|---|---|---|---|
| F-R2-01 | N-04 | Minor | After an organizer cancels an event, the participant's receipt says "Cancelled by organizer", but the participant's View event link (/events/30) shows "Event not found" instead of a page marked Cancelled. | Accepted by the tester as a known limitation. The behaviour matches the approved F-08 contract (AC-34: participants see the saved cancellation on the receipt and history; the event leaves discovery; participant event detail only exists for published events). The handoff wording "Event shows Cancelled for both roles" overstated this. Recorded as LIM-04; no fix before release. |

Observations (do not change any result): O-1 attendance panel in a second tab keeps old counts after a rejected duplicate check-in until reload; O-2 a tab keeps the Draft badge after a rejected second publish until reload; O-3 roster keeps the cancelled row as Active until reload right after event cancellation; O-4 Check in button still shown after the event end (the click is correctly rejected); O-5 an event can be published after its registration window has closed; O-6 the CSV has no totals row and uses UTC times (both as specified in the F-10 contract); O-7 Back after logout shows a blank page, /registrations redirects to login. O-1 to O-3 are LIM-01 (stale page state); O-4 and O-5 are recorded as LIM-05 and LIM-06.

Decision by the tester: **Accepted with limitations** (13 of 14 PASS; F-R2-01 accepted as a known limitation). Thanyagorn 67070503490, EN-020 T&T, 12 Dec 2026, 14:25.

## Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-11 | #76: round 2 handoff, 7 retests and 7 new cases, blank results sheet. |
| 0.2 | 2026-12-12 | #76: EN-020 results (13 PASS, 1 minor FAIL F-R2-01), observations, decision Accepted with limitations. |
