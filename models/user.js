const db = require('../config/db');

const User = {
  findById(id) {
    return db.get('SELECT id, name, email, role, status, created_at FROM users WHERE id = ?', [id]);
  },

  // Full row including the password hash (only for checking a password).
  findAuthById(id) {
    return db.get('SELECT * FROM users WHERE id = ?', [id]);
  },

  findByEmail(email) {
    return db.get('SELECT * FROM users WHERE email = ?', [String(email).toLowerCase()]);
  },

  // status: 'pending' for self-registered students, 'approved' for accounts made by an admin.
  create({ name, email, passwordHash, role, status = 'approved' }) {
    return db.insert(
      'INSERT INTO users (name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
      [name, String(email).toLowerCase(), passwordHash, role, status]
    );
  },

  listByRole(role) {
    return db.all('SELECT id, name, email, role, status, created_at FROM users WHERE role = ?', [role]);
  },

  listStudentsByStatus(status) {
    return db.all(
      `SELECT id, name, email, status, created_at FROM users
       WHERE role = 'student' AND status = ? ORDER BY created_at DESC, id DESC`,
      [status]
    );
  },

  async studentCounts() {
    const counts = { pending: 0, approved: 0, rejected: 0 };
    const rows = await db.all("SELECT status, COUNT(*) AS n FROM users WHERE role = 'student' GROUP BY status");
    rows.forEach((r) => { if (r.status in counts) counts[r.status] = r.n; });
    return counts;
  },

  // Only student accounts can be approved/rejected this way. Returns rows changed.
  setStudentStatus(id, status) {
    return db.run("UPDATE users SET status = ? WHERE id = ? AND role = 'student'", [status, id]);
  },

  setPasswordHash(id, passwordHash) {
    return db.run('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
  }
};

module.exports = User;
