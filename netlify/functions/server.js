/**
 * Netlify Functions entry point.
 * Runs the existing Express app through serverless-http and keeps one
 * cached MongoDB connection per function instance.
 */
const serverless = require('serverless-http');
const mongoose = require('mongoose');
const { app } = require('../../server');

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

const handler = serverless(app);

exports.handler = async (event, context) => {
  try {
    await connect();
  } catch (err) {
    return {
      statusCode: 503,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'Database unavailable' })
    };
  }
  context.callbackWaitsForEmptyEventLoop = false;
  return handler(event, context);
};
