const db = require('../config/db');

const Stall = {
  // Stalls students can see (removed stalls are hidden).
  all() {
    return db.all('SELECT * FROM stalls WHERE active = 1 ORDER BY name');
  },

  // Every stall (including removed ones) with login email and order count, for the admin list.
  allWithAccounts() {
    return db.all(
      `SELECT s.id, s.name, s.description, s.gcash_number, s.active, u.email, u.created_at,
              (SELECT COUNT(*) FROM orders o WHERE o.stall_id = s.id) AS order_count
       FROM stalls s JOIN users u ON u.id = s.user_id
       ORDER BY s.active DESC, s.name`
    );
  },

  async countActiveOrders(id) {
    const row = await db.get(
      "SELECT COUNT(*) AS n FROM orders WHERE stall_id = ? AND status IN ('pending_payment','accepted','preparing','ready')",
      [id]
    );
    return row.n;
  },

  // "Removing" keeps the stall's orders so past sales stay in the reports; it only
  // hides the stall from students and blocks its login.
  remove(id) {
    return db.tx(async (t) => {
      const stall = await t.get('SELECT user_id FROM stalls WHERE id = ?', [id]);
      await t.run('UPDATE stalls SET active = 0 WHERE id = ?', [id]);
      await t.run("UPDATE users SET status = 'disabled' WHERE id = ?", [stall.user_id]);
    });
  },

  restore(id) {
    return db.tx(async (t) => {
      const stall = await t.get('SELECT user_id FROM stalls WHERE id = ?', [id]);
      await t.run('UPDATE stalls SET active = 1 WHERE id = ?', [id]);
      await t.run("UPDATE users SET status = 'approved' WHERE id = ?", [stall.user_id]);
    });
  },

  findById(id) {
    return db.get('SELECT * FROM stalls WHERE id = ?', [id]);
  },

  findByUserId(userId) {
    return db.get('SELECT * FROM stalls WHERE user_id = ?', [userId]);
  },

  findByName(name) {
    return db.get('SELECT * FROM stalls WHERE lower(name) = lower(?)', [name]);
  },

  create({ name, description, userId }) {
    return db.insert('INSERT INTO stalls (name, description, user_id) VALUES (?, ?, ?)', [
      name,
      description || null,
      userId
    ]);
  },

  // Creates the login account and the stall together, or neither.
  createWithAccount({ name, description, gcashNumber, email, passwordHash }) {
    return db.tx(async (t) => {
      const userId = await t.insert(
        "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'stall')",
        [name, String(email).toLowerCase(), passwordHash]
      );
      return t.insert(
        'INSERT INTO stalls (name, description, gcash_number, user_id) VALUES (?, ?, ?, ?)',
        [name, description || null, gcashNumber || null, userId]
      );
    });
  }
};

module.exports = Stall;
