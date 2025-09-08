// Express app for URL Shortener microservice
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const shortid = require('shortid');
const fs = require('fs');

// Import custom logging middleware from Logging Middleware project
const { Log } = require('../Logging Middleware/backend/middleware/logMiddleware');

// Create Express middleware wrapper for the Log function
const loggerMiddleware = (req, res, next) => {
  const start = Date.now();
  
  // Log the incoming request
  Log('backend', 'info', 'middleware', `${req.method} ${req.path} - Request received`)
    .catch(err => console.error('Logging error:', err.message));
  
  // Override res.end to log response
  const originalEnd = res.end;
  res.end = function(...args) {
    const duration = Date.now() - start;
    Log('backend', 'info', 'middleware', `${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`)
      .catch(err => console.error('Logging error:', err.message));
    originalEnd.apply(this, args);
  };
  
  next();
};

const app = express();
const PORT = process.env.PORT || 3000;
const HOSTNAME = process.env.HOSTNAME || 'localhost';

app.use(bodyParser.json());
app.use(loggerMiddleware);

// In-memory store for URLs and stats
const urls = {};
const stats = {};

// Root route - API information
app.get('/', (req, res) => {
  res.json({
    message: 'URL Shortener Microservice',
    version: '1.0.0',
    endpoints: {
      'POST /shorturls': 'Create a short URL',
      'GET /shorturls/:shortcode': 'Redirect to original URL',
      'GET /shorturls/:shortcode/stats': 'Get URL statistics'
    },
    example: {
      create: 'POST /shorturls with {"url": "https://example.com", "validity": 30}',
      redirect: 'GET /shorturls/abc123',
      stats: 'GET /shorturls/abc123/stats'
    }
  });
});

function isAlphanumeric(str) {
  return /^[a-zA-Z0-9]+$/.test(str);
}

function getExpiry(validity) {
  const now = new Date();
  now.setMinutes(now.getMinutes() + validity);
  return now.toISOString();
}

// POST /shorturls - Create short URL
app.post('/shorturls', (req, res) => {
  const { url, validity = 30, shortcode } = req.body;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Invalid or missing URL.' });
  }
  let code = shortcode;
  if (code) {
    if (!isAlphanumeric(code)) {
      return res.status(400).json({ error: 'Shortcode must be alphanumeric.' });
    }
    if (urls[code]) {
      return res.status(409).json({ error: 'Shortcode already exists.' });
    }
  } else {
    do {
      code = shortid.generate();
    } while (urls[code]);
  }
  const expiry = getExpiry(validity);
  urls[code] = {
    url,
    created: new Date().toISOString(),
    expiry,
    validity,
    clicks: 0,
    clickDetails: []
  };
  stats[code] = [];
  res.status(201).json({
    shortLink: `http://${HOSTNAME}:${PORT}/${code}`,
    expiry
  });
});

// GET /shorturls/:shortcode - Redirect
app.get('/shorturls/:shortcode', (req, res) => {
  const { shortcode } = req.params;
  const entry = urls[shortcode];
  if (!entry) {
    return res.status(404).json({ error: 'Shortcode does not exist.' });
  }
  if (new Date() > new Date(entry.expiry)) {
    return res.status(410).json({ error: 'Short URL has expired.' });
  }
  // Log click
  entry.clicks++;
  const clickData = {
    timestamp: new Date().toISOString(),
    referrer: req.get('Referrer') || null,
    geo: 'IN' // Mock geo
  };
  entry.clickDetails.push(clickData);
  stats[shortcode].push(clickData);
  res.redirect(entry.url);
});

// GET /shorturls/:shortcode/stats - Stats
app.get('/shorturls/:shortcode/stats', (req, res) => {
  const { shortcode } = req.params;
  const entry = urls[shortcode];
  if (!entry) {
    return res.status(404).json({ error: 'Shortcode does not exist.' });
  }
  res.json({
    shortcode,
    originalUrl: entry.url,
    created: entry.created,
    expiry: entry.expiry,
    totalClicks: entry.clicks,
    clickDetails: entry.clickDetails
  });
});

app.listen(PORT, () => {
  console.log(`URL Shortener service running at http://${HOSTNAME}:${PORT}`);
});
