# Round 2 critique of the counterpart group's system (draft)

**Status: not started.** Every finding below must come from actually testing the counterpart's live system. Nothing here is a finding yet. Attack the system, never the group: no mockery and no personal or gendered remarks (−5 points).

Counterpart system and live URL: **[FILL IN]**
Date tested: **[FILL IN]**   Tested by: **[FILL IN]**

## 30-minute attack checklist

- [ ] Change ids in URLs (another user's record), logged in as an ordinary user
- [ ] Submit a saved copy of a form without the CSRF token
- [ ] Paste over-long input in every text field
- [ ] Put `<script>alert(1)</script>` in every text field and look where it comes back
- [ ] Try `' OR 1=1 --` at login
- [ ] Open every privileged URL (admin, staff pages) as an ordinary user
- [ ] Check whether each item in their Round 1 critique was really fixed

## Finding template (copy one block per finding; all five parts are required)

### Finding R2-__ **[short title]**

- **Steps:** 1. **[ ]**  2. **[ ]**  3. **[ ]**
- **Result:** **[what happened, or screenshot file name in docs/evidence/]**
- **Violates:** **[for example OWASP CSRF; the Week 12 checklist item]**
- **Severity:** **[Critical / Major / Minor / Trivial]**
- **Recommend:** **[one concrete fix]**
