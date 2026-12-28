# Triage exercise (handout sample defects H-01 – H-15)

Window: 16 hours. Total effort of all fifteen items: 27.75 hours, so 11.75 hours or more must be deferred.

**Group's decisions:** security and data exposure first, then defects that break a feature for real users, then accessibility and cosmetics. Severity (how bad) and priority (how soon) are recorded separately. We fix 15.75 hours of work and defer 12 hours.

| Order | ID | Defect (short) | Severity | Priority | Effort (h) | Running total (h) | Decision |
|---|---|---|---|---|---|---|---|
| 1 | H-01 | Any student can open another student's request by changing the id | Critical | P1 | 2 | 2 | Fix |
| 2 | H-05 | Request form has no CSRF token | Critical | P1 | 2 | 4 | Fix |
| 3 | H-04 | Failed logins write the typed password to the server log | Major | P1 | 1 | 5 | Fix |
| 4 | H-11 | Stack trace with file paths and database user shown to visitors | Major | P2 | 1 | 6 | Fix |
| 5 | H-12 | Logout is a GET link, so any page can log a user out | Minor | P2 | 1 | 7 | Fix |
| 6 | H-03 | Monthly report crashes with a 500 when a month has no requests | Major | P2 | 3 | 10 | Fix |
| 7 | H-07 | F5 after submitting files a duplicate request | Major | P2 | 1.5 | 11.5 | Fix |
| 8 | H-14 | Staff queue shows times 8 hours behind (UTC) | Major | P2 | 2 | 13.5 | Fix |
| 9 | H-10 | Stylesheet removes focus outlines on every page | Minor | P2 | 0.5 | 14 | Fix |
| 10 | H-02 | Login heading reads "Registar Office" | Trivial | P3 | 0.25 | 14.25 | Fix |
| 11 | H-06 | Status shown by colour alone, pills carry no text | Minor | P3 | 1.5 | 15.75 | Fix |
| 12 | H-13 | Long purpose pushes the table off screen on phones | Minor | P3 | 1 | 16.75 | Defer |
| 13 | H-08 | CSV export garbles names with ñ in Excel | Minor | P3 | 2 | 18.75 | Defer |
| 14 | H-09 | Staff queue takes 9 s with 500 requests (NFR-01 needs 2 s) | Major | P3 | 4 | 22.75 | Defer |
| 15 | H-15 | Bulk import fails above 1,000 rows | Minor | P4 | 5 | 27.75 | Defer |

Severity: Critical, Major, Minor, Trivial. Priority: P1 – P4.

Why the order: H-01 and H-05 let one user read or change another user's data, so they come first. H-04 and H-11 leak secrets and are cheap. H-03, H-07 and H-14 break something a real user does every day or at month end. H-10, H-02 and H-06 are small and make the product usable by everyone. The fix list ends at 15.75 hours, inside the 16-hour window.

## Deferred items

One sentence each: why it is safe to leave for now.

- H-13: only a very long purpose text is affected on phones, nothing is lost, and the page can still be scrolled sideways.
- H-08: the data in the file is correct, only the display of ñ in Excel is wrong, and opening the file as UTF-8 text shows it properly.
- H-09: nothing is lost or exposed, it only matters with about 500 open requests, which will not happen at the showcase, but it fails NFR-01 so it is the first item to fix next.
- H-15: the feature is planned for next semester and is not shown at the showcase, so no user can reach it.

## Known issues entries for the README

- The staff queue is slow at about 500 open requests (9 s against the 2 s target); needs an index and paging.
- The CSV export may show ñ wrongly in Excel; open it as UTF-8.
- Very long purpose text can widen the request table on phones.
- Bulk import of more than 1,000 rows is not supported yet.
