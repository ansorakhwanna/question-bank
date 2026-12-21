/**
 * Vercel entry point.
 * Wraps the Express app and keeps a single cached MongoDB connection
 * per serverless instance. Nothing about the app's routes changes.
 */
const mongoose = require('mongoose');
const { app } = require('../server');

let connPromise = null;

function connect() {
  if (!connPromise) {
    connPromise = mongoose
      .connect(process.env.MONGO_URI)
      .catch((err) => {
        connPromise = null;
        throw err;
      });
  }
  return connPromise;
}

module.exports = async (req, res) => {
  try {
    await connect();
  } catch (err) {
    res.statusCode = 503;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: 'Database unavailable' }));
    return;
  }
  return app(req, res);
};
