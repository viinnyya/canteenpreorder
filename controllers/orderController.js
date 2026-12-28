const Stall = require('../models/stall');
const MenuItem = require('../models/menuItem');
const CATEGORIES = require('../config/categories');
const Order = require('../models/order');
const { upload } = require('../config/upload');
const storage = require('../lib/storage');
const pickup = require('../lib/pickup');

const MAX_ACTIVE_ORDERS = 3;
const MAX_QUANTITY = 20;
const REF_PATTERN = /^[A-Z0-9][A-Z0-9 -]{5,29}$/;

const NOTICES = {
  placed: 'Order placed! The stall will check your payment soon.',
  cancelled: 'Your order was cancelled.'
};

const str = (v) => (typeof v === 'string' ? v : '');

function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function notFound(res) {
  return res.status(404).render('errors/404');
}

// Runs multer, but turns upload problems into a message instead of a crash.
function handleUpload(req, res, next) {
  upload.single('screenshot')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') req.uploadError = 'The screenshot must be 3 MB or smaller.';
      else if (err.code === 'INVALID_TYPE') req.uploadError = 'The screenshot must be a JPG, PNG or WEBP image.';
      else req.uploadError = 'The screenshot could not be uploaded. Please try again.';
    }
    next();
  });
}

async function showStallMenu(req, res) {
  const id = parseId(req.params.id);
  const stall = id ? await Stall.findById(id) : null;
  if (!stall || !stall.active) return notFound(res);

  res.render('student/menu', {
    stall,
    categories: CATEGORIES,
    slots: pickup.slots(),
    items: await MenuItem.listByStall(stall.id, { onlyAvailable: true }),
    errors: [],
    values: {}
  });
}

async function placeOrder(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const stall = id ? await Stall.findById(id) : null;
    if (!stall || !stall.active) return notFound(res);

    const menu = await MenuItem.listByStall(stall.id, { onlyAvailable: true });
    const errors = [];
    const values = {};
    const items = [];

    if (req.uploadError) errors.push(req.uploadError);

    // Quantities come from fields named qty_<menu item id>. Prices always come from the database.
    for (const m of menu) {
      const raw = str(req.body['qty_' + m.id]).trim();
      values['qty_' + m.id] = raw;
      if (raw === '') continue;
      const qty = Number(raw);
      if (!Number.isInteger(qty) || qty < 0 || qty > MAX_QUANTITY) {
        errors.push(m.name + ': quantity must be a whole number from 0 to ' + MAX_QUANTITY + '.');
      } else if (qty > 0) {
        items.push({ menuItemId: m.id, price: m.price, quantity: qty });
      }
    }
    if (items.length === 0 && errors.length === 0) errors.push('Choose at least one item.');

    const pickupRaw = str(req.body.pickupTime).trim();
    values.pickupTime = pickupRaw;
    const pickupCheck = pickup.validate(pickupRaw);
    if (!pickupCheck.ok) errors.push('That pickup time is no longer available. Please choose another.');

    const paymentRef = str(req.body.paymentRef).trim().toUpperCase();
    values.paymentRef = paymentRef;
    if (!REF_PATTERN.test(paymentRef)) {
      errors.push('Enter the GCash reference number (6 to 30 letters, numbers, spaces or dashes).');
    } else if ((await Order.paymentRefExists(paymentRef))) {
      errors.push('That reference number was already used for another order.');
    }

    if (!req.file && !req.uploadError) {
      errors.push('Upload a screenshot of your GCash receipt.');
    } else if (req.file && !storage.looksLikeImage(req.file.buffer)) {
      errors.push('The uploaded file is not a valid image.');
    }

    if ((await Order.countActiveByStudent(req.session.user.id)) >= MAX_ACTIVE_ORDERS) {
      errors.push('You already have ' + MAX_ACTIVE_ORDERS + ' active orders. Wait until one is finished.');
    }

    if (errors.length > 0) {
      return res.status(400).render('student/menu', { stall, categories: CATEGORIES, slots: pickup.slots(), items: menu, errors, values });
    }

    // Only a checked, valid image is saved.
    const screenshotPath = await storage.save(req.file);
    const orderId = await Order.create({
      studentId: req.session.user.id,
      stallId: stall.id,
      items,
      paymentRef,
      screenshotPath,
      pickupTime: pickupCheck.value
    });
    res.redirect('/orders/' + orderId + '?notice=placed');
  } catch (err) {
    next(err);
  }
}

async function listMine(req, res) {
  res.render('student/orders', { orders: await Order.listByStudent(req.session.user.id) });
}

async function showMine(req, res) {
  const id = parseId(req.params.id);
  const order = id ? await Order.findById(id) : null;
  // Another student's order looks the same as one that does not exist.
  if (!order || order.student_id !== req.session.user.id) return notFound(res);

  res.render('student/order-detail', {
    order,
    items: await Order.itemsFor(order.id),
    errors: [],
    notice: NOTICES[req.query.notice] || null
  });
}

// A student can cancel only while the stall has not yet accepted the payment.
async function cancel(req, res) {
  const id = parseId(req.params.id);
  const order = id ? await Order.findById(id) : null;
  if (!order || order.student_id !== req.session.user.id) return notFound(res);

  if ((await Order.transition(order.id, 'pending_payment', 'cancelled')) === 0) {
    return res.status(400).render('student/order-detail', {
      order: await Order.findById(order.id),
      items: await Order.itemsFor(order.id),
      errors: ['This order can no longer be cancelled because the stall has already handled it.'],
      notice: null
    });
  }
  res.redirect('/orders/' + order.id + '?notice=cancelled');
}

// Payment screenshots are private: only the student who ordered, that stall, or an admin.
async function screenshot(req, res) {
  const id = parseId(req.params.id);
  const order = id ? await Order.findById(id) : null;
  if (!order || !order.screenshot_path) return notFound(res);

  const user = req.session.user;
  let allowed = user.role === 'admin';
  if (user.role === 'student') allowed = order.student_id === user.id;
  if (user.role === 'stall') {
    const stall = await Stall.findByUserId(user.id);
    allowed = !!stall && stall.id === order.stall_id;
  }
  if (!allowed) return res.status(403).render('errors/403');

  const file = await storage.read(order.screenshot_path);
  if (!file) return notFound(res);

  res.set('Cache-Control', 'private, max-age=0');
  res.set('X-Content-Type-Options', 'nosniff');
  res.type(file.contentType).send(file.buffer);
}

module.exports = { REF_PATTERN, MAX_QUANTITY, MAX_ACTIVE_ORDERS, handleUpload, showStallMenu, placeOrder, listMine, showMine, cancel, screenshot };
