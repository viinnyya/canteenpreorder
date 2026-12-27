const db = require('../config/db');
const { ACTIVE } = require('../config/orderStatus');
const { NOW_UTC, manilaDate, manilaMinute } = require('../lib/sql');

const ACTIVE_LIST = ACTIVE.map((s) => `'${s}'`).join(', ');

const BASE_SELECT = `
  SELECT o.*, s.name AS stall_name, u.name AS student_name, u.email AS student_email
  FROM orders o
  JOIN stalls s ON s.id = o.stall_id
  JOIN users u ON u.id = o.student_id
`;

const Order = {
  // Creates the order and its items together, or neither if something fails.
  create({ studentId, stallId, items, paymentRef, screenshotPath, pickupTime = null }) {
    const total = Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;
    return db.tx(async (t) => {
      const orderId = await t.insert(
        `INSERT INTO orders (student_id, stall_id, payment_ref, screenshot_path, total, pickup_time)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [studentId, stallId, paymentRef, screenshotPath, total, pickupTime]
      );
      for (const item of items) {
        await t.run('INSERT INTO order_items (order_id, menu_item_id, quantity, price) VALUES (?, ?, ?, ?)', [
          orderId,
          item.menuItemId,
          item.quantity,
          item.price
        ]);
      }
      return orderId;
    });
  },

  findById(id) {
    return db.get(BASE_SELECT + ' WHERE o.id = ?', [id]);
  },

  itemsFor(orderId) {
    return db.all(
      `SELECT oi.quantity, oi.price, mi.name
       FROM order_items oi JOIN menu_items mi ON mi.id = oi.menu_item_id
       WHERE oi.order_id = ? ORDER BY mi.name`,
      [orderId]
    );
  },

  listByStudent(studentId) {
    return db.all(BASE_SELECT + ' WHERE o.student_id = ? ORDER BY o.id DESC', [studentId]);
  },

  // Orders for one stall. Filters (all optional): q (text), status, from/to (Manila dates).
  // The active list is sorted by pickup time so the stall sees what is due first.
  listByStall(stallId, opts = {}) {
    const { where, params } = stallFilter(stallId, opts);
    const order = opts.activeOnly
      ? `ORDER BY COALESCE(o.pickup_time, ${manilaMinute('o.created_at')}), o.id`
      : 'ORDER BY o.id DESC';
    const paging = opts.limit ? ' LIMIT ? OFFSET ?' : '';
    const extra = opts.limit ? [opts.limit, opts.offset || 0] : [];
    return db.all(BASE_SELECT + ` WHERE ${where} ${order}${paging}`, [...params, ...extra]);
  },

  async countByStall(stallId, opts = {}) {
    const { where, params } = stallFilter(stallId, opts);
    const row = await db.get(
      `SELECT COUNT(*) AS n FROM orders o JOIN users u ON u.id = o.student_id WHERE ${where}`,
      params
    );
    return row.n;
  },

  // Numbers for the stall dashboard (today = Philippine date).
  stallSummary(stallId, today) {
    return db.get(
      `SELECT
         SUM(CASE WHEN ${manilaDate('created_at')} = ? THEN 1 ELSE 0 END) AS orders_today,
         COALESCE(SUM(CASE WHEN ${manilaDate('created_at')} = ?
               AND status IN ('accepted','preparing','ready','picked_up','no_show') THEN total END), 0) AS revenue_today,
         SUM(CASE WHEN status = 'pending_payment' THEN 1 ELSE 0 END) AS to_verify,
         SUM(CASE WHEN status IN (${ACTIVE_LIST}) THEN 1 ELSE 0 END) AS active
       FROM orders WHERE stall_id = ?`,
      [today, today, stallId]
    );
  },

  async countActiveByStudent(studentId) {
    const row = await db.get(
      `SELECT COUNT(*) AS n FROM orders WHERE student_id = ? AND status IN (${ACTIVE_LIST})`,
      [studentId]
    );
    return row.n;
  },

  async paymentRefExists(paymentRef) {
    return !!(await db.get('SELECT 1 AS x FROM orders WHERE payment_ref = ? LIMIT 1', [paymentRef]));
  },

  // Changes the status only if the order is still in the expected status (so two people acting at the
  // same moment, e.g. a student cancelling while the stall accepts, cannot both win). Returns rows changed.
  transition(id, from, to, rejectReason = null) {
    return db.run(
      `UPDATE orders SET status = ?, reject_reason = COALESCE(?, reject_reason), updated_at = ${NOW_UTC}
       WHERE id = ? AND status = ?`,
      [to, rejectReason, id, from]
    );
  }
};

function stallFilter(stallId, { activeOnly = false, q = '', status = '', from = '', to = '' } = {}) {
  const clauses = ['o.stall_id = ?'];
  const params = [stallId];
  if (activeOnly) clauses.push(`o.status IN (${ACTIVE_LIST})`);
  if (status) { clauses.push('o.status = ?'); params.push(status); }
  if (from) { clauses.push(`${manilaDate('o.created_at')} >= ?`); params.push(from); }
  if (to) { clauses.push(`${manilaDate('o.created_at')} <= ?`); params.push(to); }
  if (q) {
    const like = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
    clauses.push("(u.name ILIKE ? ESCAPE '\\' OR u.email ILIKE ? ESCAPE '\\' OR o.payment_ref ILIKE ? ESCAPE '\\' OR CAST(o.id AS TEXT) = ?)");
    params.push(like, like, like, q);
  }
  return { where: clauses.join(' AND '), params };
}

module.exports = Order;
