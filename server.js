// Starts the app on a port. app.js only builds and exports it, so tests can import it
// without opening a port. On Netlify the function in netlify/functions/server.js wraps app.js.
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
