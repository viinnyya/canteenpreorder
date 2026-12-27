const Stall = require('../models/stall');
const User = require('../models/user');
const Report = require('../models/report');
const Order = require('../models/order');
const { todayManila } = require('../lib/dates');

async function student(req, res) {
  res.render('dashboards/student', { stalls: await Stall.all() });
}

async function stall(req, res) {
  const myStall = await Stall.findByUserId(req.session.user.id);
  const summary = myStall ? await Order.stallSummary(myStall.id, todayManila()) : null;
  res.render('dashboards/stall', { stall: myStall, summary });
}

async function admin(req, res) {
  const today = todayManila();
  res.render('dashboards/admin', {
    stallCount: (await Stall.all()).length,
    counts: await User.studentCounts(),
    today: await Report.summary({ from: today, to: today }),
    allTime: await Report.summary({}),
    best: await Report.bestSellers({}, 3)
  });
}

module.exports = { student, stall, admin };
