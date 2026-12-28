// Test setup shared by all test files.
//
// SAFETY: the tests wipe every table. They run ONLY against the database named in
// TEST_DATABASE_URL, and that database name must contain "test". They never read DATABASE_URL,
// so the development or live (Supabase) database cannot be reset by mistake.
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) {
  throw new Error('TEST_DATABASE_URL is not set. Point it at a separate test database, for example postgresql://postgres@localhost:5432/canteen_test');
}
const dbName = decodeURIComponent(testUrl.split('/').pop().split('?')[0]);
if (!/test/i.test(dbName)) {
  throw new Error('Refusing to run: the test database name "' + dbName + '" must contain "test".');
}
if (process.env.DATABASE_URL && process.env.DATABASE_URL === testUrl) {
  throw new Error('Refusing to run: TEST_DATABASE_URL is the same as DATABASE_URL.');
}

// The app reads DATABASE_URL when it loads, so point it at the test database first.
process.env.DATABASE_URL = testUrl;
process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'test-secret-not-for-real-use';
delete process.env.SUPABASE_URL; // screenshots stay in the local uploads folder during tests
delete process.env.SUPABASE_SERVICE_KEY;
delete process.env.NETLIFY;

const db = require('../config/db');
const Order = require('../models/order');

async function resetDb() {
  await db.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  await db.query(
    'TRUNCATE order_items, orders, menu_items, stalls, users, session RESTART IDENTITY CASCADE'
  );
}

async function addUser(name, email, password, role, status = 'approved') {
  const hash = await bcrypt.hash(password, 4); // low cost: tests stay fast
  return db.insert(
    'INSERT INTO users (name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
    [name, email, hash, role, status]
  );
}

// Two stalls (one item each), two students, one admin, one student waiting for approval.
async function seed() {
  const ids = {};
  ids.admin = await addUser('Test Admin', 'admin@test.local', 'adminpass1', 'admin');
  ids.studentA = await addUser('Student A', 'a@test.local', 'studentA-pass', 'student');
  ids.studentB = await addUser('Student B', 'b@test.local', 'studentB-pass', 'student');
  ids.pending = await addUser('Pending Person', 'wait@test.local', 'pending-pass1', 'student', 'pending');
  ids.stallUser1 = await addUser('Stall One', 'stall1@test.local', 'stall1-pass', 'stall');
  ids.stallUser2 = await addUser('Stall Two', 'stall2@test.local', 'stall2-pass', 'stall');
  ids.stall1 = await db.insert(
    'INSERT INTO stalls (name, description, gcash_number, user_id) VALUES (?, ?, ?, ?)',
    ['Stall One', 'Test stall', '09123456789', ids.stallUser1]
  );
  ids.stall2 = await db.insert(
    'INSERT INTO stalls (name, description, gcash_number, user_id) VALUES (?, ?, ?, ?)',
    ['Stall Two', 'Test stall', '09123456789', ids.stallUser2]
  );
  ids.item1 = await db.insert('INSERT INTO menu_items (stall_id, name, price) VALUES (?, ?, ?)', [ids.stall1, 'Tapsilog', 75]);
  ids.item2 = await db.insert('INSERT INTO menu_items (stall_id, name, price) VALUES (?, ?, ?)', [ids.stall2, 'Iced Coffee', 45]);
  return ids;
}

// An order for a student at a stall, created straight in the database.
function makeOrder(studentId, stallId, menuItemId, ref) {
  return Order.create({
    studentId,
    stallId,
    items: [{ menuItemId, price: 75, quantity: 1 }],
    paymentRef: ref,
    screenshotPath: 'test-none.png',
    pickupTime: null
  });
}

// Reads the hidden CSRF field out of a page, the way a browser form would send it back.
async function csrfFrom(agent, url) {
  const res = await agent.get(url);
  const m = /name="_csrf" value="([a-f0-9]+)"/.exec(res.text);
  if (!m) throw new Error('No CSRF token found on ' + url);
  return m[1];
}

// Logs in through the real login form, with the real token.
async function login(agent, email, password) {
  const token = await csrfFrom(agent, '/login');
  return agent.post('/login').type('form').send({ _csrf: token, email, password });
}

async function close() {
  await db.pool.end();
}

module.exports = { db, resetDb, seed, makeOrder, csrfFrom, login, close };
