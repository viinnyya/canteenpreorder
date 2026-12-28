# Defect log

Build: `main` at commit `57054a7`. Environment: Windows/Linux, Node 24, Chrome, local app with a fresh SQLite database.

## Summary

| ID | Title | Severity | Priority | Test case | Status |
|---|---|---|---|---|---|
| DEF-001 | No CSRF protection: state-changing requests are accepted without a token | Critical | P1 | TC-30 | Fixed (commit d624af5), retested |
| DEF-002 | Server announces its software in the `X-Powered-By: Express` header | Trivial | P4 | TC-31 | Fixed (commit d624af5), retested |

Result of run 1: 33 of 35 cases passed, 2 failed, 1 not yet run (TC-35, needs a real classmate).

---

## DEF-001 — No CSRF protection

| Field | Value |
|---|---|
| Found by | Automated run 1 (2026-12-19). Re-confirmed by: ____________ |
| Test case | TC-30 |
| Build commit | `57054a7` |
| Environment | Chrome, `http://localhost:3000`, signed in as S1 |
| Steps | 1. Sign in as S1. 2. Open DevTools → Console on any page. 3. Run `fetch('/logout',{method:'POST'})`. |
| Actual | The server accepted the request with no token: it answered with a redirect and S1 was signed out. The same applies to every POST route (cancel order, accept/reject order, menu changes, admin approve/reject, password change). A dry run with curl also cancelled an order with a POST that carried a foreign `Origin` header and no token. |
| Expected | A POST without a valid CSRF token is rejected with HTTP 403 and nothing changes. |
| Severity | Critical (security; the handout lists this kind of defect as a high-severity example) |
| Priority | P1 |
| Traces to | R10; handout sample H-05 |
| Evidence | `docs/evidence/TC-30-csrf.png` |
| Assigned | ____________ |
| Status | Fixed (commit d624af5, branch `fix/DEF-001-csrf`) |
| Retest | Pass (retest): POST without token → 403; wrong token → 403; all forms with the token work (34 earlier cases re-run, no regressions). Evidence: `TC-30-csrf-retest.png`, `TC-30-csrf-retest-page.png` |

Fix: new `middleware/csrf.js` (token per session, checked on every POST), hidden `_csrf` field in all 16 forms, upload forms send the token in the action address.

Note: session cookies are `SameSite=Lax`, which already stops most cross-site form posts in modern browsers. A server-side token is still required (Lab 15 route tests, Lab 17 UAT), and it protects older browsers and same-site attacks.

## DEF-002 — `X-Powered-By` header exposed

| Field | Value |
|---|---|
| Found by | Automated run 1 (2026-12-19). Re-confirmed by: ____________ |
| Test case | TC-31 |
| Build commit | `57054a7` |
| Environment | Chrome DevTools → Network → `/login` response headers |
| Steps | 1. Open DevTools → Network. 2. Reload `/login`. 3. Read the response headers. |
| Actual | `X-Powered-By: Express` is present. |
| Expected | The header is not sent. |
| Severity | Trivial (information disclosure; helps an attacker pick known Express exploits) |
| Priority | P4 |
| Traces to | R10 |
| Evidence | `docs/evidence/TC-31-headers.png` |
| Assigned | ____________ |
| Status | Fixed (commit d624af5), `app.disable('x-powered-by')` in `app.js` |
| Retest | Pass (retest): header absent. Evidence: `TC-31-headers-retest.png` |
