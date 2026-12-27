// Netlify runs the whole Express app as one function.
const serverless = require('serverless-http');
const app = require('../../app');

module.exports.handler = serverless(app, { basePath: '/.netlify/functions/server' });
