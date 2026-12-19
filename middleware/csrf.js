// CSRF protection (synchronizer token).
// Every session gets a random token. Every form sends it back as the hidden field `_csrf`.
// POST, PUT, PATCH and DELETE requests without the right token are refused with HTTP 403.
//
// Multipart (file upload) forms cannot be read before the upload is parsed, so those forms
// put the token in the action URL instead: action="/stalls/1/order?_csrf=<token>".
const crypto = require('crypto');

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

function sameToken(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function csrfProtection(req, res, next) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  res.locals.csrfToken = req.session.csrfToken;

  if (SAFE_METHODS.includes(req.method)) return next();

  const sent =
    (req.body && req.body._csrf) || req.query._csrf || req.get('x-csrf-token');
  if (sameToken(sent, req.session.csrfToken)) return next();

  res.status(403).render('errors/csrf');
}

module.exports = csrfProtection;
