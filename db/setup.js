// Creates the tables and seeds demo data in the database named by DATABASE_URL.
// Usage: npm run db:setup   (safe to re-run; it will not duplicate seed rows)
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

async function ensureUser(name, email, password, role) {
  const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return existing.id;
  const hash = await bcrypt.hash(password, 10);
  return db.insert('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [
    name,
    email,
    hash,
    role
  ]);
}

// Demo stall accounts + menus (change or remove before real use)
const demoStalls = [
  {
    name: 'Aling Rosa Silog',
    email: 'rosa.stall@my.cspc.edu.ph',
    description: 'Silog meals and rice bowls',
    gcashNumber: '09123456789',
    menu: [['Tapsilog', 75], ['Longsilog', 60], ['Tosilog', 65]]
  },
  {
    name: 'Kape at Tinapay',
    email: 'kape.stall@my.cspc.edu.ph',
    description: 'Coffee, snacks and pastries',
    gcashNumber: '09123456789',
    menu: [['Iced Coffee', 45], ['Ensaymada', 30], ['Pandesal Pack', 25]]
  }
];

async function main() {
  await db.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@my.cspc.edu.ph').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'change-me-before-demo';
  await ensureUser('System Admin', adminEmail, adminPassword, 'admin');

  for (const s of demoStalls) {
    if (await db.get('SELECT id FROM stalls WHERE name = ?', [s.name])) continue;
    const userId = await ensureUser(s.name, s.email, 'stall12345', 'stall');
    const stallId = await db.insert(
      'INSERT INTO stalls (name, description, gcash_number, user_id) VALUES (?, ?, ?, ?)',
      [s.name, s.description, s.gcashNumber, userId]
    );
    for (const [name, price] of s.menu) {
      await db.run('INSERT INTO menu_items (stall_id, name, price) VALUES (?, ?, ?)', [stallId, name, price]);
    }
  }

  await ensureUser('Demo Student', 'student@my.cspc.edu.ph', 'student12345', 'student');

  console.log('Database ready.');
  console.log('Admin account:', adminEmail);
  console.log('Demo stall accounts use password: stall12345');
  console.log('Demo student account: student@my.cspc.edu.ph / student12345');
}

main()
  .then(() => db.pool.end())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
