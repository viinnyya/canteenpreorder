# Test cases — Campus Canteen Pre-order System

**Build under test:** `main` at commit `57054a7`
**Environment:** Windows, Node 24, Chrome (latest), app at `http://localhost:3000`, fresh SQLite database (`DB_PATH=./db/test.db`, created with `npm run db:setup`)
**How it was run:** run 1 was an automated browser run on 2026-12-19: a script drove Chrome through each case and added a green status bar at the bottom of every screenshot showing the HTTP status (the number the DevTools Network tab shows). Group re-run (by hand, by the testers named in the defect log): ____________
**Data rule:** all data below is invented. No real student names, numbers, emails or receipts are used.

## Test accounts

| Key | Role | Email | Password |
|---|---|---|---|
| ADM | Admin | `admin@my.cspc.edu.ph` | the `SEED_ADMIN_PASSWORD` in the tester's local `.env` |
| STL-A | Stall (Aling Rosa Silog) | `rosa.stall@my.cspc.edu.ph` | `stall12345` |
| STL-B | Stall (Kape at Tinapay) | `kape.stall@my.cspc.edu.ph` | `stall12345` |
| S1 | Student "Ana Reyes" | `s1@my.cspc.edu.ph` | `test-password` |
| S2 | Student "Marco Villanueva" | `s2@my.cspc.edu.ph` | `test-password` |

`ORDER_A` = the order S1 creates in TC-16. Its id is noted at that point and reused in TC-12, TC-15, TC-23.
`receipt-sample.png` = a small invented PNG (for example a blank image saved from Paint). It is never a real GCash receipt.

## Requirements and traceability

> The requirement ids below are the ones used in this document. If the group's requirements document uses different ids (FR-01, NFR-02 …), replace them here and in the Req. column.

| Req. | Requirement | Priority | Test cases |
|---|---|---|---|
| R1 | A student registers with a school email (`@my.cspc.edu.ph`), a valid name and a password of 8–72 characters | P1 | TC-01, 04, 05, 06, 07, 08, 09 |
| R2 | A new student cannot sign in until an admin approves the account | P1 | TC-02, 03, 27 |
| R3 | Users sign in with email and password; failures do not reveal which part was wrong | P1 | TC-10, 11 |
| R4 | Each role sees only its own pages (student, stall, admin); anonymous users are sent to login | P1 | TC-13, 14, 15 |
| R5 | A student places an order with a GCash reference number and a receipt screenshot | P1 | TC-16, 17, 18, 19, 20, 21, 22 |
| R6 | A student can only see and change their own orders | P1 | TC-12 |
| R7 | A stall accepts or rejects orders for its own stall and moves them through the allowed statuses | P1 | TC-15, 23, 24 |
| R8 | A stall manages its menu (name 2–60 characters, price above 0 and up to 10,000, at most 2 decimals) | P2 | TC-25, 26 |
| R9 | An admin creates a stall account with a valid GCash number | P2 | TC-28, 29 |
| R10 | The system resists common attacks: CSRF, XSS, SQL injection, information leaks | P1 | TC-11, 26, 27, 30, 31 |
| R11 | The pages are usable without a mouse, at 200% zoom and without relying on colour | P2 | TC-32, 33, 34 |
| R12 | A first-time student can place an order without help | P2 | TC-35 |

## AI-generated features

> The AI column holds the entry number from the group's AI log. These provisional numbers must be matched to the real log before submitting.

| AI log entry (provisional) | Feature | Test cases |
|---|---|---|
| AI-01 | Order form and server-side order validation | TC-16 – TC-22 |
| AI-02 | Stall GCash number (normalising and validation) | TC-28, TC-29 |
| AI-03 | Menu management and validation | TC-25, TC-26 |
| AI-04 | Student approval flow | TC-02, TC-03 |
| AI-05 | "Ube and calamansi" redesign, light/dark theme | TC-32, TC-33, TC-34 |

## Test cases

Result values: `Pass`, `Fail → DEF-nnn`, `Pass (retest)`.

| ID | Title | Category | Precondition | Steps | Expected result | Req. | AI | Actual | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-01 | Register with valid data | Functional | Not signed in | 1. Open `/register`. 2. Name `Ana Reyes`, email `s1@my.cspc.edu.ph`, password and confirm `test-password`. 3. Submit. | Account is created with status "pending"; the page moves on to the login page with a message that an admin must approve the account, and no error. | R1 | Account created, page moved to /login?notice=registered. Visible text: "Registration received. An administrator must approve your account before you can log in." | Pass | TC-01-register.png |
| TC-02 | Pending student cannot sign in | Negative | TC-01 done, S1 not yet approved | 1. Open `/login`. 2. Sign in as S1. | Sign-in is refused (HTTP 403) with the message "Your registration is still waiting for admin approval." | R2 | HTTP 403; message: "Your registration is still waiting for admin approval." | Pass | TC-02-pending-login.png |
| TC-03 | Admin approves; student can sign in | Functional | S1 pending | 1. Sign in as ADM. 2. Open the pending students list. 3. Approve "Ana Reyes". 4. Sign out. 5. Sign in as S1. | S1 lands on the student page (`/student`). | R2 | After approval S1 signed in and landed on /student | Pass | TC-03-approve-click.png, TC-03-student-home.png |
| TC-04 | Name too short (1 character) | Boundary | Not signed in | 1. Open `/register`. 2. Name `A`, email `bound1@my.cspc.edu.ph`, password `test-password`, same confirm. 3. Submit. | Registration is refused (HTTP 400): "Name must be between 2 and 60 characters." No account is created. | R1 | HTTP 400; message: "Name must be between 2 and 60 characters." | Pass | TC-04-name-1char.png |
| TC-05 | Name too long (61 characters) | Boundary | Not signed in | 1. Open `/register`. 2. Name = 61 letters `x` (60 `x` + 1 `x`), email `bound2@my.cspc.edu.ph`, password `test-password`. 3. Submit. | Registration is refused (HTTP 400): "Name must be between 2 and 60 characters." (A 60-character name is accepted.) | R1 | HTTP 400; message: "Name must be between 2 and 60 characters." | Pass | TC-05-name-61chars.png |
| TC-06 | Names with ñ and an apostrophe | Boundary | Not signed in | 1. Register `Niño Peña` (`nino@my.cspc.edu.ph`). 2. Register `Pat O'Brien` (`pat@my.cspc.edu.ph`). 3. Sign in as ADM and open the pending list. | Both accounts are created and appear in the list exactly as typed: `Niño Peña` and `Pat O'Brien`, with no garbled characters and no error. | R1 | Registration HTTP results after redirect: 200, 200. Pending list contains "Niño Peña": true, "Pat O'Brien": true | Pass | TC-06-special-names.png |
| TC-07 | Password one character short (7) | Boundary | Not signed in | 1. Open `/register`. 2. Valid name and new email `bound3@my.cspc.edu.ph`, password and confirm `1234567`. 3. Submit. | Refused (HTTP 400): "Password must be at least 8 characters." (8 characters is accepted.) | R1 | HTTP 400; message: "Password must be at least 8 characters." | Pass | TC-07-password-7.png |
| TC-08 | Password one character too long (73) | Boundary | Not signed in | 1. Open `/register`. 2. Valid name and email `bound4@my.cspc.edu.ph`; password and confirm = 73 letters `p`. 3. Submit. | Refused (HTTP 400): "Password must be at most 72 characters." (72 characters is accepted.) | R1 | HTTP 400; message: "Password must be at most 72 characters." | Pass | TC-08-password-73.png |
| TC-09 | Email outside the school domain | Negative | Not signed in | 1. Open `/register`. 2. Name `Test Gmail`, email `ana@gmail.com`, password `test-password`. 3. Submit. | Refused (HTTP 400): "Students must register with a @my.cspc.edu.ph email address." | R1 | HTTP 400; message: "Students must register with a @my.cspc.edu.ph email address." | Pass | TC-09-email-domain.png |
| TC-10 | Wrong password | Negative | S1 approved | 1. Open `/login`. 2. Email `s1@my.cspc.edu.ph`, password `wrongwrong`. 3. Submit. | Refused (HTTP 401): "Invalid email or password." The message does not say which of the two was wrong. | R3 | HTTP 401; message: "Invalid email or password." | Pass | TC-10-wrong-pw.png |
| TC-11 | SQL-injection text in the email field | Security | Not signed in | 1. Open `/login`. 2. Email `a'or'1'='1@my.cspc.edu.ph`, password `x`. 3. Submit. | Refused (HTTP 401): "Invalid email or password." No database error, stack trace or signed-in page appears. | R3, R10 | HTTP 401; message: "Invalid email or password."; stack trace/SQL text on page: false | Pass | TC-11-sqli.png |
| TC-12 | Student opens another student's order | Security | ORDER_A created by S1 (TC-16); signed in as S2 | 1. As S2, open `/orders/<ORDER_A id>` by typing the address. | HTTP 404 "not found" page. No order details are shown. | R6 | S2 opened /orders/1: HTTP 404; page text: "Canteen pre-order Marco Villanueva student Account Log out 404 That page doesn't" | Pass | TC-12-cross-account.png |
| TC-13 | Student opens the admin page | Security | Signed in as S1 | 1. Open `/admin` by typing the address. | HTTP 403 forbidden page. No admin content is shown. | R4 | S1 opened /admin: HTTP 403; page text: "Canteen pre-order Ana Reyes student Account Log out 403 You don't have permissio" | Pass | TC-13-role-403.png |
| TC-14 | Anonymous user opens a protected page | Security | Signed out (use a private window) | 1. Open `/orders`. | Redirected (HTTP 302) to `/login`. No order data is shown. | R4 | Opened /orders signed out; ended on /login (redirect from /orders returned 302 first) | Pass | TC-14-anon-redirect.png |
| TC-15 | Stall opens another stall's order | Security | ORDER_A (stall Aling Rosa) exists; signed in as STL-B | 1. As STL-B, open `/stall/orders/<ORDER_A id>`. | HTTP 404 page. STL-B sees no details of ORDER_A. | R4, R7 | Kape opened /stall/orders/1: HTTP 404; shows ORDER_A data: false | Pass | TC-15-other-stall.png |
| TC-16 | Place a valid order | Functional | S1 signed in; stall Aling Rosa has "Tapsilog" | 1. Open the Aling Rosa stall page. 2. Quantity `2` for Tapsilog. 3. Pickup time "ASAP". 4. Reference `GC-100001`. 5. Attach `receipt-sample.png`. 6. Submit. Note the order id. | Redirected (HTTP 302) to the new order page showing status "Awaiting payment check", the reference `GC-100001` and total ₱150.00. | R5 | Landed on /orders/1?notice=placed (ORDER_A id 1); page shows status "Awaiting payment check": true, ref GC-100001: true, total 150.00: true | Pass | TC-16-valid-order.png |
| TC-17 | Quantity above the maximum (21) | Boundary | S2 signed in | 1. Open the Aling Rosa page. 2. Tapsilog quantity `21`. 3. Reference `GC-200001`, attach `receipt-sample.png`. 4. Submit. | Refused (HTTP 400): "Tapsilog: quantity must be a whole number from 0 to 20." No order is created. (20 is accepted.) | R5 | HTTP 400; message: "Tapsilog: quantity must be a whole number from 0 to 20." | Pass | TC-17-qty-21.png |
| TC-18 | Payment reference too short (5) | Boundary | S2 signed in | 1. Open the Aling Rosa page. 2. Tapsilog quantity `1`, reference `AB123`, attach `receipt-sample.png`. 3. Submit. | Refused (HTTP 400): "Enter the GCash reference number (6 to 30 letters, numbers, spaces or dashes)." (`AB1234` with 6 characters is accepted.) | R5 | HTTP 400; message: "Enter the GCash reference number (6 to 30 letters, numbers, spaces or dashes)." | Pass | TC-18-ref-5chars.png |
| TC-19 | Payment reference already used | Negative | TC-16 done; S2 signed in | 1. Open the Aling Rosa page. 2. Tapsilog quantity `1`, reference `GC-100001`, attach `receipt-sample.png`. 3. Submit. | Refused (HTTP 400): "That reference number was already used for another order." | R5 | HTTP 400; message: "That reference number was already used for another order." | Pass | TC-19-ref-duplicate.png |
| TC-20 | A text file renamed to .png | Security | S2 signed in; a file `fake.png` containing the text `not an image` | 1. Open the Aling Rosa page. 2. Quantity `1`, reference `GC-200002`, attach `fake.png`. 3. Submit. | Refused (HTTP 400): "The uploaded file is not a valid image." | R5, R10 | HTTP 400; message: "The uploaded file is not a valid image." | Pass | TC-20-fake-image.png |
| TC-21 | Screenshot larger than 3 MB | Boundary | S2 signed in; a real photo larger than 3 MB | 1. Open the Aling Rosa page. 2. Quantity `1`, reference `GC-200003`, attach the large photo. 3. Submit. | Refused (HTTP 400): "The screenshot must be 3 MB or smaller." | R5 | HTTP 400; message: "The screenshot must be 3 MB or smaller." | Pass | TC-21-big-file.png |
| TC-22 | Reference with spaces and lower case | Boundary | S2 signed in | 1. Open the Aling Rosa page. 2. Quantity `1`, reference `  gc-7777  ` (two spaces before and after), attach `receipt-sample.png`. 3. Submit. 4. Open the new order. | The order is created (HTTP 302) and shows the reference as `GC-7777`: trimmed and upper-case. | R5 | Redirected (HTTP 302) to the new order page; reference shown as GC-7777 (trimmed, upper-case). | Pass | TC-22-ref-trimmed.png |
| TC-23 | Rejection reason too short (2) | Boundary | STL-A signed in; ORDER_A is "Awaiting payment check" | 1. Open ORDER_A at `/stall/orders/<id>`. 2. Reject with reason `ab`. | Refused (HTTP 400) with "Give a reason for rejecting (3 to 200 characters), for example "Amount does not match"." ORDER_A stays "Awaiting payment check". | R7 | HTTP 400; message: "Give a reason for rejecting (3 to 200 characters), for example "Amount does not match"."; order still shows "Awaiting payment check": true | Pass | TC-23-reason-2chars.png |
| TC-24 | Status change from an out-of-date page | Negative | STL-A signed in; S2's order from TC-22 is "Awaiting payment check" | 1. Open that order in two browser tabs. 2. In tab 1, reject it with reason `Amount does not match`. 3. In tab 2 (not reloaded), click the Accept button. | Tab 2 shows (HTTP 400): "That status change is not allowed for this order." The order stays "rejected". | R7 | Tab 2 after clicking Accept: HTTP 400; message: "That status change is not allowed for this order."; order status afterwards shows Rejected: true | Pass | TC-24-stale-tab.png |
| TC-25 | Menu price above the maximum | Boundary | STL-A signed in | 1. Open `/stall/menu`. 2. Add item name `Silog C`, price `10000.01`, any category. 3. Submit. | Refused (HTTP 400): "Price must be more than 0 and at most 10,000." No item is added. (`10000` is accepted.) | R8 | HTTP 400; message: "Price must be more than 0 and at most 10,000." | Pass | TC-25-price-max.png |
| TC-26 | HTML in a menu item name | Security | STL-A signed in | 1. Add item name `<b>Bold</b>`, price `20`. 2. Sign in as S1 and open the Aling Rosa page. | The item is listed as the plain text `<b>Bold</b>` (the tags are shown, not applied). Nothing appears in bold. | R8, R10 | Student menu text contains literal "<b>Bold</b>": true; a real <b> element rendered: false | Pass | TC-26-menu-xss.png |
| TC-27 | Script tag in a registration name | Security | Not signed in | 1. Register with name `<script>alert(1)</script>`, email `xss@my.cspc.edu.ph`, password `test-password`. 2. Sign in as ADM and open the pending students list. | The name is shown as plain text `<script>alert(1)</script>`. No alert dialog appears. | R2, R10 | Pending list shows literal text: true; alert dialog opened: false | Pass | TC-27-name-xss.png |
| TC-28 | GCash number too short | Boundary | ADM signed in | 1. Open the admin stalls page. 2. Create stall `Test Stall A`, email `a@my.cspc.edu.ph`, password `stall-pass-1`, GCash number `12345`. 3. Submit. | Refused (HTTP 400): "Enter a valid GCash number (11 digits, starting with 09)." No stall is created. | R9 | HTTP 400; message: "Enter a valid GCash number (11 digits, starting with 09)." | Pass | TC-28-gcash-short.png |
| TC-29 | GCash number typed with spaces | Boundary | ADM signed in | 1. Create stall `Test Stall B`, email `b@my.cspc.edu.ph`, password `stall-pass-1`, GCash number `0917 123 4567`. 2. Open the stalls list. | The stall is created and its GCash number is shown as `09171234567`. | R9 | Stall created; the stalls list shows the GCash number as 09171234567. | Pass | TC-29-gcash-spaced.png |
| TC-30 | State-changing request without a CSRF token | Security | S1 signed in, on any page of the site | 1. Open DevTools → Console. 2. Run `fetch('/logout',{method:'POST'}).then(r=>console.log(r.status, r.url))`. | The server rejects the request with HTTP 403 because no CSRF token was sent. The user stays signed in. | R10 | A POST to /logout sent from the page console with no CSRF token was accepted: the server answered with a redirect (not 403) and the user was signed out (checked on the next page load). RETEST after fix: the POST with no token returns HTTP 403 and the user stays signed in; a POST with a wrong token also returns 403; the real forms (which carry the token) still work. | Pass (retest) | TC-30-csrf.png, TC-30-csrf-retest.png, TC-30-csrf-retest-page.png |
| TC-31 | Server does not announce its software | Security | Any page | 1. Open DevTools → Network. 2. Reload `/login`. 3. Click the `login` request and read the Response Headers. | The response has no `X-Powered-By` header. | R10 | The /login response includes the header X-Powered-By: Express. RETEST after fix: the /login response has no X-Powered-By header. | Pass (retest) | TC-31-headers.png, TC-31-headers-retest.png |
| TC-32 | Place an order with the keyboard only | Accessibility | S1 signed in; mouse not used | 1. Using only Tab, Shift+Tab, Space and Enter, open the Aling Rosa page, fill the order form and reach the Submit button. | Every control can be reached and used; a visible focus outline is shown on each control in turn; the Submit button can be activated with Enter. | R11 | Using only Tab, the focus reached: qty_1, pickupTime, paymentRef, screenshot, submit. Controls with no visible focus indicator: none. Submit button reached: true | Pass | TC-32-keyboard-1.png, TC-32-keyboard-2.png, TC-32-keyboard-3.png, TC-32-keyboard-submit.png |
| TC-33 | 200% zoom on the order page | Accessibility | S1 signed in | 1. Open the Aling Rosa page. 2. Press Ctrl and `+` until Chrome shows 200%. 3. Scroll through the whole page. | There is no horizontal scrollbar; no text is cut off; every control is still reachable. | R11 | At a 550 px wide viewport (equal to 200% zoom on a 1100 px window) the page scrollWidth is 550 and the window width is 550; horizontal scrolling needed: false | Pass | TC-33-zoom.png, TC-33-zoom-bottom.png |
| TC-34 | Order status without colour | Accessibility | S1 has ORDER_A; S1 signed in | 1. Open `/orders`. 2. DevTools → three dots → More tools → Rendering → "Emulate vision deficiencies" → Achromatopsia. | The status of ORDER_A is still readable from its text label ("Awaiting payment check"), not only from its colour. | R11 | With Achromatopsia emulation on, the orders page shows the status as text: "Awaiting payment check"/"Rejected" present = true | Pass | TC-34-greyscale.png |
| TC-35 | First-time student places an order unaided | Usability | A classmate who has never used the system; S1 signed in | 1. Give the classmate the goal: "Order one Tapsilog from Aling Rosa and pay." 2. Do not help. Note where they hesitate and the time taken. | The classmate completes the order without help in under 5 minutes, and does not ask what to do on the GCash payment step. | R12 | AI-01 | | | |

## Field coverage (handout checklist)

| Field | Empty | 1 char | Min | Max | Max+1 | ñ | O'Brien | Spaces |
|---|---|---|---|---|---|---|---|---|
| Name (register) | run once, note in TC-04 | TC-04 | 2 chars (note in TC-04) | 60 chars (note in TC-05) | TC-05 | TC-06 | TC-06 | — |
| Password | — | — | 8 (note in TC-07) | 72 (note in TC-08) | TC-08 | — | — | — |
| Payment reference | — | — | 6 (note in TC-18) | 30 (note) | 31 (note) | TC-18 note | — | TC-22 |
| Quantity | — | — | 1 (TC-16) | 20 (note in TC-17) | TC-17 | — | — | — |

> Notes: before submitting, run the extra values marked "(note)" once each and write the result in the Actual column of the case they belong to, or add rows for them.
