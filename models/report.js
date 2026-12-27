const db = require('../config/db');
const { manilaDate, manilaHour } = require('../lib/sql');
const { dayList } = require('../lib/dates');

// Sales only count orders whose payment was verified by the stall.
// Rejected and still-unchecked orders are never revenue.
const PAID = "('accepted','preparing','ready','picked_up','no_show')";

// created_at is stored in UTC; reports group by Philippine date.
const DAY = manilaDate('o.created_at');
const HOUR = manilaHour('o.created_at');

// filter: { from, to, stallId }. With stallId, every report covers that one stall only.
// paidOnly = false is for the status breakdown, which must also see rejected and cancelled orders.
function range({ from, to, stallId }, paidOnly = true) {
  const clauses = paidOnly ? [`o.status IN ${PAID}`] : [];
  const params = [];
  if (from) { clauses.push(`${DAY} >= ?`); params.push(from); }
  if (to) { clauses.push(`${DAY} <= ?`); params.push(to); }
  if (stallId) { clauses.push('o.stall_id = ?'); params.push(stallId); }
  return { where: clauses.length ? clauses.join(' AND ') : '1 = 1', params };
}

const money = (n) => Math.round(n * 100) / 100;

const Report = {
  summary(filter) {
    const { where, params } = range(filter);
    return db.get(
      `SELECT COUNT(*) AS orders, COALESCE(SUM(o.total), 0) AS revenue,
              COALESCE(ROUND(CAST(AVG(o.total) AS NUMERIC), 2), 0) AS average
       FROM orders o WHERE ${where}`,
      params
    );
  },

  bestSellers(filter, limit = 10) {
    const { where, params } = range(filter);
    return db.all(
      `SELECT m.name AS item, s.name || CASE WHEN s.active = 0 THEN ' (removed)' ELSE '' END AS stall,
              SUM(oi.quantity) AS sold, SUM(oi.quantity * oi.price) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN menu_items m ON m.id = oi.menu_item_id
       JOIN stalls s ON s.id = o.stall_id
       WHERE ${where}
       GROUP BY oi.menu_item_id, m.name, s.name, s.active
       ORDER BY sold DESC, revenue DESC, item
       LIMIT ?`,
      [...params, limit]
    );
  },

  byStall(filter) {
    const { where, params } = range(filter);
    return db.all(
      `SELECT s.name || CASE WHEN s.active = 0 THEN ' (removed)' ELSE '' END AS stall, COUNT(o.id) AS orders,
              COALESCE(SUM(o.total), 0) AS revenue
       FROM stalls s
       LEFT JOIN orders o ON o.stall_id = s.id AND ${where}
       GROUP BY s.id
       ORDER BY revenue DESC, s.name`,
      params
    );
  },

  byDay(filter) {
    const { where, params } = range(filter);
    return db.all(
      `SELECT ${DAY} AS day, COUNT(*) AS orders, SUM(o.total) AS revenue
       FROM orders o WHERE ${where}
       GROUP BY 1 ORDER BY 1 DESC LIMIT 14`,
      params
    );
  },

  // Busiest hours (Philippine time), useful for stall staffing.
  byHour(filter) {
    const { where, params } = range(filter);
    return db.all(
      `SELECT ${HOUR} AS hour, COUNT(*) AS orders
       FROM orders o WHERE ${where}
       GROUP BY 1 ORDER BY orders DESC, hour LIMIT 5`,
      params
    );
  },

  // One row per item sold, for the CSV export.
  salesRows(filter) {
    const { where, params } = range(filter);
    return db.all(
      `SELECT o.id AS order_id, ${DAY} AS date,
              to_char(o.created_at::timestamp + interval '8 hours', 'HH24:MI') AS time,
              s.name AS stall, m.category AS category, m.name AS item,
              oi.quantity AS quantity, oi.price AS unit_price,
              ROUND(CAST(oi.quantity * oi.price AS NUMERIC), 2) AS line_total, o.status AS status
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN menu_items m ON m.id = oi.menu_item_id
       JOIN stalls s ON s.id = o.stall_id
       WHERE ${where}
       ORDER BY o.id, m.name`,
      params
    );
  },

  // All orders in the period, any status, to show how many were rejected or never picked up.
  statusCounts(filter) {
    const { where, params } = range(filter, false);
    return db.all(`SELECT o.status, COUNT(*) AS count FROM orders o WHERE ${where} GROUP BY o.status`, params);
  },

  // Total number of items sold (not orders).
  async itemsSold(filter) {
    const { where, params } = range(filter);
    const row = await db.get(
      `SELECT COALESCE(SUM(oi.quantity), 0) AS items
       FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE ${where}`,
      params
    );
    return row.items;
  },

  // One entry for every date in the window, zeros included, so the chart has no gaps.
  async dailySeries(filter, win) {
    const { where, params } = range({ ...filter, from: win.start, to: win.end });
    const rows = await db.all(
      `SELECT ${DAY} AS day, COUNT(*) AS orders, COALESCE(SUM(o.total), 0) AS revenue
       FROM orders o WHERE ${where} GROUP BY 1`,
      params
    );
    const byDate = new Map(rows.map((r) => [r.day, r]));
    return dayList(win.start, win.end).map((d) => {
      const r = byDate.get(d);
      return r ? { day: d, orders: r.orders, revenue: money(r.revenue) } : { day: d, orders: 0, revenue: 0 };
    });
  },

  // Orders per hour of the day (Philippine time): always 24 entries.
  async hourlySeries(filter) {
    const { where, params } = range(filter);
    const rows = await db.all(
      `SELECT ${HOUR} AS hour, COUNT(*) AS orders, COALESCE(SUM(o.total), 0) AS revenue
       FROM orders o WHERE ${where} GROUP BY 1`,
      params
    );
    const byHour = new Map(rows.map((r) => [r.hour, r]));
    return Array.from({ length: 24 }, (_, h) => {
      const r = byHour.get(h);
      return { hour: h, orders: r ? r.orders : 0, revenue: r ? money(r.revenue) : 0 };
    });
  },

  byCategory(filter) {
    const { where, params } = range(filter);
    return db.all(
      `SELECT m.category AS category, SUM(oi.quantity) AS sold, SUM(oi.quantity * oi.price) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN menu_items m ON m.id = oi.menu_item_id
       WHERE ${where}
       GROUP BY m.category
       ORDER BY revenue DESC, m.category`,
      params
    );
  }
};

module.exports = Report;
