// Route tests: real requests through the whole app (routes, session, CSRF check, database).
// Forms are sent with the real CSRF token read from the page, never with protection switched off.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { db, resetDb, seed, makeOrder, csrfFrom, login, close } = require('./helpers');
const app = require('../app');

let ids;
let orderOfB;

before(async () => {
  await resetDb();
  ids = await seed();
  orderOfB = await makeOrder(ids.studentB, ids.stall1, ids.item1, 'REF-B-0001');
});
after(close);

test('R-01 a login without the CSRF token is refused with 403', async () => {
  const res = await request(app).post('/login').type('form').send({ email: 'a@test.local', password: 'studentA-pass' });
  assert.equal(res.status, 403);
});

test('R-02 a login with the real token works and goes to the student home', async () => {
  const agent = request.agent(app);
  const res = await login(agent, 'a@test.local', 'studentA-pass');
  assert.equal(res.status, 302);
  assert.equal(res.headers.location, '/student');
});

test('R-03 a wrong password is refused with 401 and no session is created', async () => {
  const agent = request.agent(app);
  const res = await login(agent, 'a@test.local', 'wrong-password');
  assert.equal(res.status, 401);
  assert.match(res.text, /Invalid email or password/);
  const home = await agent.get('/student');
  assert.equal(home.status, 302);
  assert.equal(home.headers.location, '/login');
});

test('R-04 an account waiting for approval cannot log in', async () => {
  const agent = request.agent(app);
  const res = await login(agent, 'wait@test.local', 'pending-pass1');
  assert.equal(res.status, 403);
  assert.match(res.text, /waiting for admin approval/);
});

test('R-05 a visitor with a non-school email can register, but the account is pending', async () => {
  const agent = request.agent(app);
  const token = await csrfFrom(agent, '/register');
  const res = await agent.post('/register').type('form').send({
    _csrf: token, name: 'Fire Officer', email: 'officer@fire.gov.ph',
    password: 'visitor-pass1', confirmPassword: 'visitor-pass1'
  });
  assert.equal(res.status, 302);
  const row = await db.get('SELECT role, status FROM users WHERE email = ?', ['officer@fire.gov.ph']);
  assert.deepEqual({ role: row.role, status: row.status }, { role: 'student', status: 'pending' });
});

test("R-06 student A cannot read student B's order: 404, same as a missing order", async () => {
  const agent = request.agent(app);
  await login(agent, 'a@test.local', 'studentA-pass');
  const other = await agent.get('/orders/' + orderOfB);
  const missing = await agent.get('/orders/999999');
  assert.equal(other.status, 404);
  assert.equal(missing.status, 404);
});

test("R-07 student A cannot open B's payment screenshot: 403", async () => {
  const agent = request.agent(app);
  await login(agent, 'a@test.local', 'studentA-pass');
  const res = await agent.get('/orders/' + orderOfB + '/screenshot');
  assert.equal(res.status, 403);
});

test('R-08 a student cannot open an admin page: 403', async () => {
  const agent = request.agent(app);
  await login(agent, 'a@test.local', 'studentA-pass');
  const res = await agent.get('/admin/stalls');
  assert.equal(res.status, 403);
});

test('R-09 a logged-out visitor is sent to the login page', async () => {
  const res = await request(app).get('/orders');
  assert.equal(res.status, 302);
  assert.equal(res.headers.location, '/login');
});

test('R-10 an order with quantity 21 is refused with 400 and nothing is saved', async () => {
  const agent = request.agent(app);
  await login(agent, 'a@test.local', 'studentA-pass');
  const token = await csrfFrom(agent, '/stalls/' + ids.stall1);
  const before = (await db.get('SELECT COUNT(*) AS n FROM orders')).n;
  const res = await agent
    .post('/stalls/' + ids.stall1 + '/order?_csrf=' + token)
    .field('qty_' + ids.item1, '21')
    .field('pickupTime', '')
    .field('paymentRef', 'GC-QTY-0021');
  assert.equal(res.status, 400);
  assert.match(res.text, /quantity must be a whole number from 0 to 20/);
  const after = (await db.get('SELECT COUNT(*) AS n FROM orders')).n;
  assert.equal(after, before);
});

test("R-11 stall two cannot see or change stall one's order", async () => {
  const agent = request.agent(app);
  await login(agent, 'stall2@test.local', 'stall2-pass');
  const view = await agent.get('/stall/orders/' + orderOfB);
  assert.equal(view.status, 404);
  const token = await csrfFrom(agent, '/stall/orders');
  const change = await agent.post('/stall/orders/' + orderOfB + '/status').type('form').send({ _csrf: token, status: 'accepted' });
  assert.equal(change.status, 404);
  const row = await db.get('SELECT status FROM orders WHERE id = ?', [orderOfB]);
  assert.equal(row.status, 'pending_payment');
});

test('R-12 the owning stall can accept the order, but cannot skip a step', async () => {
  const agent = request.agent(app);
  await login(agent, 'stall1@test.local', 'stall1-pass');
  const token = await csrfFrom(agent, '/stall/orders');
  const skip = await agent.post('/stall/orders/' + orderOfB + '/status').type('form').send({ _csrf: token, status: 'ready' });
  assert.equal(skip.status, 400);
  const ok = await agent.post('/stall/orders/' + orderOfB + '/status').type('form').send({ _csrf: token, status: 'accepted' });
  assert.equal(ok.status, 302);
  const row = await db.get('SELECT status FROM orders WHERE id = ?', [orderOfB]);
  assert.equal(row.status, 'accepted');
});

test('R-13 responses do not reveal the server software', async () => {
  const res = await request(app).get('/login');
  assert.equal(res.headers['x-powered-by'], undefined);
});
