// Route protection. Use these on any route that must not be open to everyone.
const User = require('../models/user');

// Checks the session against the database on every request, so an admin's decision
// (reject a student, remove a stall) takes effect immediately, not at next login.
async function currentUser(req, res) {
  const sessionUser = req.session.user;
  if (!sessionUser) {
    res.redirect('/login');
    return null;
  }
  const dbUser = await User.findById(sessionUser.id);
  if (!dbUser || dbUser.status !== 'approved' || dbUser.role !== sessionUser.role) {
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.redirect('/login?notice=signedout');
    });
    return null;
  }
  return dbUser;
}

async function requireLogin(req, res, next) {
  try {
    if (!(await currentUser(req, res))) return;
    next();
  } catch (err) {
    next(err);
  }
}

// requireRole('admin') or requireRole('stall', 'admin')
function requireRole(...roles) {
  return async (req, res, next) => {
    try {
      const user = await currentUser(req, res);
      if (!user) return;
      if (!roles.includes(user.role)) {
        return res.status(403).render('errors/403');
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

// Admin pages: admin only, plus the number of students waiting for approval (shown on the tab).
function requireAdmin(req, res, next) {
  requireRole('admin')(req, res, async (err) => {
    if (err) return next(err);
    try {
      res.locals.pendingCount = (await User.studentCounts()).pending;
      next();
    } catch (e) {
      next(e);
    }
  });
}

module.exports = { requireLogin, requireRole, requireAdmin };
