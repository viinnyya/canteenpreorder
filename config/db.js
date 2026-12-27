// PostgreSQL (Supabase) access. Every function is async.
// Write SQL with ? placeholders; they are turned into $1, $2 ... here.
require('dotenv').config();
const { Pool, types } = require('pg');

// COUNT/SUM come back as bigint and ROUND as numeric (strings by default). The app expects numbers.
types.setTypeParser(20, (v) => parseInt(v, 10));
types.setTypeParser(1700, (v) => parseFloat(v));

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing. Copy .env.example to .env and set it.');
}

const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(process.env.DATABASE_URL);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: local ? false : { rejectUnauthorized: false },
  max: 3,
  idleTimeoutMillis: 10000
});

function convert(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => '$' + ++i);
}

function api(runner) {
  const q = (sql, params = []) => runner.query(convert(sql), params);
  return {
    query: q,
    all: async (sql, params) => (await q(sql, params)).rows,
    get: async (sql, params) => (await q(sql, params)).rows[0],
    // Number of rows changed by an UPDATE/DELETE.
    run: async (sql, params) => (await q(sql, params)).rowCount,
    // INSERT ... returns the new id.
    insert: async (sql, params) => (await q(sql + ' RETURNING id', params)).rows[0].id
  };
}

const db = api(pool);
db.pool = pool;

// Runs fn(tx) in one transaction: everything is saved, or nothing is.
db.tx = async (fn) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(api(client));
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (e) { /* ignore */ }
    throw err;
  } finally {
    client.release();
  }
};

module.exports = db;
