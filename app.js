require('dotenv').config();
require('express-async-errors'); // lets async route handlers pass errors to the error page
const express = require('express');
const path = require('path');
const sessionMiddleware = require('./config/session');
const csrfProtection = require('./middleware/csrf');

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 3000;

// Behind Netlify's proxy: needed so secure cookies and the real protocol work.
app.set('trust proxy', 1);

app.engine('ejs', require('ejs').__express); // named explicitly so the Netlify bundler includes ejs
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Helpers every EJS view can use.
app.locals.orderStatus = require('./config/orderStatus');
app.locals.formatPickup = require('./lib/pickup').format;
app.locals.peso = require('./lib/charts').peso;
app.locals.formatTime = (s) =>
  new Date(String(s).replace(' ', 'T') + 'Z').toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    dateStyle: 'medium',
    timeStyle: 'short'
  });

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(sessionMiddleware);

// Make the logged-in user available to every EJS view as `user`.
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.csrfToken = req.session.csrfToken || '';
  next();
});

// CSRF check for every POST. Needs the session and the parsed body, so it sits right here.
app.use(csrfProtection);

app.use(require('./routes'));

app.use((req, res) => {
  res.status(404).render('errors/404');
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('errors/500', { user: res.locals.user || null });
});

// Run directly (npm start) -> listen. Imported by the Netlify function -> just export the app.
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
