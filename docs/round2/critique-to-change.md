# Critique-to-change table (Round 2)

One row for every item in the Round 1 critique we received, including items we disagree with. An item we did not change says "Not changed", gives a technical reason, and is listed in the README's Known limitations.

**Status.** Two changes below are confirmed with evidence. The remaining rows must be copied from the written Round 1 critique our group received; they are not filled in here because that critique is not in the repository.

| Critique | Raised in Round 1 | Issue | What changed | Evidence |
|---|---|---|---|---|
| C-01 | Registration was limited to `@my.cspc.edu.ph` emails, so outsiders (visitors, police or fire department staff) could not use the system **[CONFIRM this was in the critique; it came from the instructor]** | **[#__]** | Any valid email can register; every account still waits for admin approval | PR #33; route test R-05 (a `fire.gov.ph` address registers and is pending) |
| C-02 | The login page was the landing page; no public home page **[CONFIRM this was in the critique]** | **[#__]** | Public home page at `/` with how it works, who it is for and register/login buttons | PR #34 |
| C-03 | CSRF protection missing on forms (found by our own testing, DEF-001) | **[#__]** | Per-session token on every form; a POST without it returns 403 | PR #29, commit `d624af5`; TC-30 passes; defect log DEF-001 |
| C-04 to C-__ | **[FILL IN from the Round 1 critique, one row each]** | | | |

Rows already in the Known limitations (not changed): no login-attempt limit, no email verification, no forgot-password page, receipt images not compressed. Add the technical reason for each if the critique raised it.
