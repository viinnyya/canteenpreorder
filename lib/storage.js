// Where receipt screenshots live.
//  - With SUPABASE_URL + SUPABASE_SERVICE_KEY set: a private Supabase Storage bucket (the live site).
//  - Otherwise: the local "uploads" folder (so the app still runs on a laptop without Supabase).
// The browser never gets a storage link: images are always served through the app, which checks who is asking.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EXTENSIONS } = require('../config/upload');

const BUCKET = process.env.SUPABASE_BUCKET || 'receipts';
const LOCAL_DIR = path.join(__dirname, '..', 'uploads');
const useSupabase = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);

let client = null;
function supabase() {
  if (!client) {
    const { createClient } = require('@supabase/supabase-js');
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false }
    });
  }
  return client;
}

// The browser's content type can be faked, so also check the file's first bytes.
function looksLikeImage(buf) {
  if (!buf || buf.length < 12) return false;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP';
  return isJpeg || isPng || isWebp;
}

// Random names: nothing from the user's file name is ever used.
async function save(file) {
  const name = crypto.randomBytes(16).toString('hex') + EXTENSIONS[file.mimetype];
  if (useSupabase) {
    const { error } = await supabase().storage.from(BUCKET).upload(name, file.buffer, {
      contentType: file.mimetype,
      upsert: false
    });
    if (error) throw new Error('Receipt upload failed: ' + error.message);
  } else {
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
    fs.writeFileSync(path.join(LOCAL_DIR, name), file.buffer);
  }
  return name;
}

// Returns { buffer, contentType } or null.
async function read(name) {
  const safe = path.basename(String(name));
  const ext = path.extname(safe).toLowerCase();
  const contentType = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }[ext] || 'application/octet-stream';
  if (useSupabase) {
    const { data, error } = await supabase().storage.from(BUCKET).download(safe);
    if (error || !data) return null;
    return { buffer: Buffer.from(await data.arrayBuffer()), contentType };
  }
  const file = path.join(LOCAL_DIR, safe);
  if (!fs.existsSync(file)) return null;
  return { buffer: fs.readFileSync(file), contentType };
}

module.exports = { save, read, looksLikeImage, useSupabase };
