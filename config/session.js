require('dotenv').config();
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const db = require('./db');

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing. Copy .env.example to .env and set it.');
}

// On Netlify the site is always served over HTTPS, so the cookie can be marked secure.
const onNetlify = !!process.env.NETLIFY || process.env.COOKIE_SECURE === '1';

module.exports = session({
  // The "session" table is created by db/schema.sql.
  store: new PgStore({ pool: db.pool, tableName: 'session', pruneSessionInterval: false }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: onNetlify,
    maxAge: 8 * 60 * 60 * 1000 // 8 hours
  }
});
