const db = require('../config/db');

const MenuItem = {
  listByStall(stallId, { onlyAvailable = false } = {}) {
    const sql =
      'SELECT * FROM menu_items WHERE stall_id = ?' +
      (onlyAvailable ? ' AND available = 1' : '') +
      ' ORDER BY name';
    return db.all(sql, [stallId]);
  },

  findById(id) {
    return db.get('SELECT * FROM menu_items WHERE id = ?', [id]);
  },

  create({ stallId, name, price, category = 'Meals' }) {
    return db.insert('INSERT INTO menu_items (stall_id, name, price, category) VALUES (?, ?, ?, ?)', [
      stallId,
      name,
      price,
      category
    ]);
  },

  update(id, { name, price, category }) {
    return db.run('UPDATE menu_items SET name = ?, price = ?, category = ? WHERE id = ?', [
      name,
      price,
      category,
      id
    ]);
  },

  // Adds new items and updates existing ones (matched by name, ignoring case). All or nothing.
  importRows(stallId, rows) {
    return db.tx(async (t) => {
      let added = 0;
      let updated = 0;
      for (const r of rows) {
        const existing = await t.get(
          'SELECT id FROM menu_items WHERE stall_id = ? AND lower(name) = lower(?)',
          [stallId, r.name]
        );
        if (existing) {
          await t.run(
            'UPDATE menu_items SET name = ?, price = ?, category = ?, available = ? WHERE id = ?',
            [r.name, r.price, r.category, r.available, existing.id]
          );
          updated++;
        } else {
          await t.run(
            'INSERT INTO menu_items (stall_id, name, price, category, available) VALUES (?, ?, ?, ?, ?)',
            [stallId, r.name, r.price, r.category, r.available]
          );
          added++;
        }
      }
      return { added, updated };
    });
  },

  setAvailable(id, available) {
    return db.run('UPDATE menu_items SET available = ? WHERE id = ?', [available ? 1 : 0, id]);
  },

  async hasOrders(id) {
    return !!(await db.get('SELECT 1 AS x FROM order_items WHERE menu_item_id = ? LIMIT 1', [id]));
  },

  remove(id) {
    return db.run('DELETE FROM menu_items WHERE id = ?', [id]);
  }
};

module.exports = MenuItem;
