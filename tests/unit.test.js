// Unit tests: one function at a time, with values at the limit (min, max, max + 1).
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { close } = require('./helpers'); // sets up the test environment first

const { validateRegistration } = require('../controllers/authController');
const { REF_PATTERN } = require('../controllers/orderController');
const pickup = require('../lib/pickup');
const dates = require('../lib/dates');
const csv = require('../lib/csv');
const menuCsv = require('../lib/menuCsv');
const { TRANSITIONS } = require('../config/orderStatus');

after(close);

const valid = { name: 'Juan Dela Cruz', email: 'juan@example.com', password: 'longenough1', confirmPassword: 'longenough1' };
const check = (over) => validateRegistration({ ...valid, ...over });

test('U-01 name: 2 and 60 characters are accepted, 1 and 61 are refused', () => {
  assert.equal(check({ name: 'Jo' }).length, 0);
  assert.equal(check({ name: 'x'.repeat(60) }).length, 0);
  assert.equal(check({ name: 'J' }).length, 1);
  assert.equal(check({ name: 'x'.repeat(61) }).length, 1);
});

test('U-02 password: 8 and 72 characters are accepted, 7 and 73 are refused', () => {
  const pw = (n) => ({ password: 'p'.repeat(n), confirmPassword: 'p'.repeat(n) });
  assert.equal(check(pw(8)).length, 0);
  assert.equal(check(pw(72)).length, 0);
  assert.equal(check(pw(7)).length, 1);
  assert.equal(check(pw(73)).length, 1);
});

test('U-03 registration: a mismatched confirmation and a bad email are refused', () => {
  assert.ok(check({ confirmPassword: 'different1' }).some((m) => /do not match/.test(m)));
  assert.ok(check({ email: 'not-an-email' }).some((m) => /valid email/.test(m)));
});

test('U-04 registration: a non-school email is accepted (visitors may register)', () => {
  assert.equal(check({ email: 'officer@fire.gov.ph' }).length, 0);
});

test('U-05 GCash reference: 6 and 30 characters match, 5 and 31 do not', () => {
  assert.ok(REF_PATTERN.test('AB12CD'));
  assert.ok(REF_PATTERN.test('A'.repeat(30)));
  assert.ok(!REF_PATTERN.test('AB12C'));
  assert.ok(!REF_PATTERN.test('A'.repeat(31)));
});

test('U-06 GCash reference: a lower-case or symbol-filled value does not match', () => {
  assert.ok(!REF_PATTERN.test('ab12cd34'));
  assert.ok(!REF_PATTERN.test('AB12<script>'));
  assert.ok(!REF_PATTERN.test('-AB12CD')); // must start with a letter or number
});

test('U-07 pickup: empty means "as soon as ready"; a made-up time is refused', () => {
  assert.deepEqual(pickup.validate(''), { ok: true, value: null });
  assert.equal(pickup.validate('1999-01-01 00:00').ok, false);
});

test('U-08 pickup: the first slot is accepted, and slots are 15 minutes apart', () => {
  const now = Date.UTC(2026, 11, 28, 4, 0, 0); // fixed clock: 12:00 Philippine time
  const slots = pickup.slots(now);
  assert.equal(slots.length, 12);
  assert.equal(slots[0].value, '2026-12-28 12:15'); // at least 15 minutes ahead
  assert.equal(slots[1].value, '2026-12-28 12:30');
  assert.equal(pickup.validate(slots[0].value, now).ok, true);
  assert.equal(pickup.validate('2026-12-28 12:00', now).ok, false); // too soon
});

test('U-09 dates: a real date is kept, an impossible one is refused', () => {
  assert.equal(dates.cleanDate('2026-12-28'), '2026-12-28');
  assert.equal(dates.cleanDate('2026-02-30'), '');
  assert.equal(dates.cleanDate('28/12/2026'), '');
});

test('U-10 dates: "from" after "to" is an error', () => {
  const r = dates.readRange({ from: '2026-12-31', to: '2026-12-01' });
  assert.equal(r.errors.length, 1);
});

test('U-11 order status: only the allowed next steps exist', () => {
  assert.deepEqual(TRANSITIONS.pending_payment, ['accepted', 'rejected']);
  assert.ok(!TRANSITIONS.ready.includes('accepted'));
  assert.equal(TRANSITIONS.picked_up, undefined); // finished orders cannot move on
});

test('U-12 menu CSV: a file with no price column is refused; a good file is accepted', () => {
  assert.ok(menuCsv.parseImport('name,category\nTapsilog,Meals').errors.length > 0);
  const ok = menuCsv.parseImport('name,price,category,available\nTapsilog,75,Meals,1');
  assert.equal(ok.errors.length, 0);
  assert.equal(ok.rows.length, 1);
});

test('U-13 CSV: a cell starting with = is made safe against spreadsheet formulas', () => {
  const out = csv.stringify([['=HYPERLINK("http://x")', 'ok']]);
  assert.ok(!out.startsWith('=')); // safeCell prefixes it
});
