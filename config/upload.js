// Receipt screenshots are kept in memory while the request runs, then saved by lib/storage.js
// (Supabase Storage on the live site). Nothing is written to the server's disk by multer.
const multer = require('multer');

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!EXTENSIONS[file.mimetype]) {
      const err = new Error('Invalid file type');
      err.code = 'INVALID_TYPE';
      return cb(err);
    }
    cb(null, true);
  }
});

module.exports = { upload, EXTENSIONS };
