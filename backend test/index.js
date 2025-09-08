// Complete URL Shortener Microservice
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const validator = require('validator');
const shortid = require('shortid');
const url = require('url');
const fs = require('fs');
const path = require('path');

// Import custom logging middleware from Logging Middleware project
let Log;
try {
  const logModule = require('../Logging Middleware/backend/middleware/logMiddleware');
  Log = logModule.Log;
  console.log('✅ Logging middleware connected successfully');
} catch (err) {
  console.warn('⚠️  Logging middleware not available, using console logging');
  Log = async (component, level, category, message) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${level.toUpperCase()}] [${component}] [${category}] ${message}`);
  };
}

const app = express();
const PORT = process.env.PORT || 3000;
const HOSTNAME = process.env.HOSTNAME || 'localhost';
const BASE_URL = process.env.BASE_URL || `http://${HOSTNAME}:${PORT}`;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  }
});

const createLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // limit each IP to 10 URL creation requests per minute
  message: {
    error: 'Too many URL shortening requests, please try again later.',
    retryAfter: '1 minute'
  }
});

app.use(limiter);
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// Custom logging middleware
const loggerMiddleware = (req, res, next) => {
  const start = Date.now();
  const userAgent = req.get('User-Agent') || 'Unknown';
  const ip = req.ip || req.connection.remoteAddress || 'Unknown';
  
  // Log the incoming request
  Log('backend', 'info', 'service', `${req.method} ${req.path} - IP: ${ip} - UA: ${userAgent}`)
    .catch(err => console.error('Logging error:', err.message));
  
  // Override res.end to log response
  const originalEnd = res.end;
  res.end = function(...args) {
    const duration = Date.now() - start;
    Log('backend', 'info', 'service', `${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`)
      .catch(err => console.error('Logging error:', err.message));
    originalEnd.apply(this, args);
  };
  
  next();
};

app.use(loggerMiddleware);

// Data persistence (file-based for simplicity, can be replaced with database)
const DATA_DIR = path.join(__dirname, 'data');
const URLS_FILE = path.join(DATA_DIR, 'urls.json');
const STATS_FILE = path.join(DATA_DIR, 'stats.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Load existing data
let urls = {};
let stats = {};

try {
  if (fs.existsSync(URLS_FILE)) {
    urls = JSON.parse(fs.readFileSync(URLS_FILE, 'utf8'));
  }
  if (fs.existsSync(STATS_FILE)) {
    stats = JSON.parse(fs.readFileSync(STATS_FILE, 'utf8'));
  }
} catch (err) {
  console.error('Error loading data:', err.message);
}

// Save data to files
const saveData = () => {
  try {
    fs.writeFileSync(URLS_FILE, JSON.stringify(urls, null, 2));
    fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2));
  } catch (err) {
    console.error('Error saving data:', err.message);
  }
};

// Save data periodically and on exit
setInterval(saveData, 30000); // Save every 30 seconds
process.on('SIGINT', () => {
  saveData();
  process.exit(0);
});
process.on('SIGTERM', () => {
  saveData();
  process.exit(0);
});

// Utility functions
const isValidUrl = (string) => {
  try {
    const parsedUrl = new URL(string);
    return ['http:', 'https:'].includes(parsedUrl.protocol);
  } catch {
    return false;
  }
};

const isAlphanumeric = (str) => {
  return /^[a-zA-Z0-9_-]+$/.test(str);
};

const generateShortcode = () => {
  let code;
  do {
    code = shortid.generate().replace(/[^a-zA-Z0-9]/g, '');
    if (code.length < 6) {
      code += Math.random().toString(36).substring(2, 8);
    }
  } while (urls[code] || code.length < 4);
  return code.substring(0, 8);
};

const getExpiry = (validity) => {
  const now = new Date();
  now.setMinutes(now.getMinutes() + validity);
  return now.toISOString();
};

const isExpired = (expiryDate) => {
  return new Date() > new Date(expiryDate);
};

const sanitizeUrl = (inputUrl) => {
  // Add protocol if missing
  if (!/^https?:\/\//i.test(inputUrl)) {
    inputUrl = 'http://' + inputUrl;
  }
  return inputUrl;
};

// Clean up expired URLs periodically
const cleanupExpiredUrls = () => {
  const now = new Date();
  let cleanedCount = 0;
  
  Object.keys(urls).forEach(shortcode => {
    if (urls[shortcode].expiry && isExpired(urls[shortcode].expiry)) {
      delete urls[shortcode];
      delete stats[shortcode];
      cleanedCount++;
    }
  });
  
  if (cleanedCount > 0) {
    Log('backend', 'info', 'service', `Cleaned up ${cleanedCount} expired URLs`)
      .catch(err => console.error('Logging error:', err.message));
    saveData();
  }
};

// Run cleanup every hour
setInterval(cleanupExpiredUrls, 60 * 60 * 1000);

// API Routes

// Root route - API documentation
app.get('/', (req, res) => {
  res.json({
    name: 'URL Shortener Microservice',
    version: '1.0.0',
    description: 'A complete URL shortener service with analytics and security features',
    endpoints: {
      'POST /api/shorten': 'Create a short URL',
      'GET /api/urls': 'List all URLs (admin)',
      'GET /api/stats': 'Get overall statistics',
      'GET /:shortcode': 'Redirect to original URL',
      'GET /api/:shortcode/stats': 'Get URL statistics',
      'DELETE /api/:shortcode': 'Delete a short URL',
      'PUT /api/:shortcode/extend': 'Extend URL validity'
    },
    examples: {
      create: {
        url: 'POST /api/shorten',
        body: {
          url: 'https://example.com',
          validity: 30,
          customCode: 'mycode'
        }
      },
      redirect: 'GET /abc123',
      stats: 'GET /api/abc123/stats'
    },
    features: [
      'Custom short codes',
      'URL expiration',
      'Click analytics',
      'Rate limiting',
      'Security headers',
      'Data persistence',
      'Automatic cleanup'
    ]
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  const totalUrls = Object.keys(urls).length;
  const activeUrls = Object.keys(urls).filter(code => !isExpired(urls[code].expiry)).length;
  
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    totalUrls,
    activeUrls,
    memory: process.memoryUsage()
  });
});

// POST /api/shorten - Create short URL
app.post('/api/shorten', createLimiter, async (req, res) => {
  try {
    const { url, validity = 30, customCode, title, description } = req.body;
    
    // Validate URL
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ 
        error: 'Invalid or missing URL.',
        code: 'INVALID_URL'
      });
    }
    
    const sanitizedUrl = sanitizeUrl(url.trim());
    
    if (!isValidUrl(sanitizedUrl)) {
      return res.status(400).json({ 
        error: 'Invalid URL format. URL must be a valid HTTP/HTTPS URL.',
        code: 'INVALID_URL_FORMAT'
      });
    }
    
    // Validate validity period
    if (validity < 1 || validity > 525600) { // Max 1 year
      return res.status(400).json({
        error: 'Validity must be between 1 minute and 525600 minutes (1 year).',
        code: 'INVALID_VALIDITY'
      });
    }
    
    // Handle custom shortcode
    let shortcode = customCode;
    if (shortcode) {
      shortcode = shortcode.trim();
      
      if (shortcode.length < 3 || shortcode.length > 20) {
        return res.status(400).json({
          error: 'Custom shortcode must be between 3 and 20 characters.',
          code: 'INVALID_SHORTCODE_LENGTH'
        });
      }
      
      if (!isAlphanumeric(shortcode)) {
        return res.status(400).json({
          error: 'Shortcode can only contain letters, numbers, hyphens, and underscores.',
          code: 'INVALID_SHORTCODE_FORMAT'
        });
      }
      
      if (urls[shortcode]) {
        return res.status(409).json({
          error: 'Shortcode already exists. Please choose a different one.',
          code: 'SHORTCODE_EXISTS'
        });
      }
    } else {
      shortcode = generateShortcode();
    }
    
    const expiryDate = getExpiry(validity);
    const createdDate = new Date().toISOString();
    
    // Store URL data
    urls[shortcode] = {
      originalUrl: sanitizedUrl,
      shortcode,
      title: title || null,
      description: description || null,
      created: createdDate,
      expiry: expiryDate,
      validity,
      clicks: 0,
      lastClicked: null,
      clickDetails: [],
      createdBy: req.ip || 'unknown'
    };
    
    stats[shortcode] = {
      clicks: [],
      dailyStats: {},
      referrers: {},
      countries: {},
      browsers: {}
    };
    
    await Log('backend', 'info', 'url-shortener', `Short URL created: ${shortcode} -> ${sanitizedUrl}`);
    
    res.status(201).json({
      success: true,
      data: {
        shortcode,
        originalUrl: sanitizedUrl,
        shortUrl: `${BASE_URL}/${shortcode}`,
        created: createdDate,
        expiry: expiryDate,
        validityMinutes: validity
      }
    });
    
  } catch (error) {
    await Log('backend', 'error', 'url-shortener', `Error creating short URL: ${error.message}`);
    res.status(500).json({
      error: 'Internal server error while creating short URL.',
      code: 'INTERNAL_ERROR'
    });
  }
});

// GET /:shortcode - Redirect to original URL
app.get('/:shortcode', async (req, res) => {
  try {
    const { shortcode } = req.params;
    
    if (!shortcode || !isAlphanumeric(shortcode)) {
      return res.status(400).json({
        error: 'Invalid shortcode format.',
        code: 'INVALID_SHORTCODE'
      });
    }
    
    const urlData = urls[shortcode];
    
    if (!urlData) {
      await Log('backend', 'warning', 'url-shortener', `Shortcode not found: ${shortcode}`);
      return res.status(404).json({
        error: 'Short URL not found.',
        code: 'NOT_FOUND'
      });
    }
    
    if (isExpired(urlData.expiry)) {
      await Log('backend', 'warning', 'url-shortener', `Expired shortcode accessed: ${shortcode}`);
      return res.status(410).json({
        error: 'Short URL has expired.',
        code: 'EXPIRED',
        expiredOn: urlData.expiry
      });
    }
    
    // Record click analytics
    const now = new Date().toISOString();
    const userAgent = req.get('User-Agent') || 'Unknown';
    const referrer = req.get('Referrer') || req.get('Referer') || 'Direct';
    const ip = req.ip || req.connection.remoteAddress || 'Unknown';
    
    const clickData = {
      timestamp: now,
      ip: ip.replace(/^::ffff:/, ''), // Clean IPv6 mapped IPv4
      userAgent,
      referrer,
      country: 'Unknown' // Could integrate with GeoIP service
    };
    
    // Update URL data
    urlData.clicks++;
    urlData.lastClicked = now;
    urlData.clickDetails.push(clickData);
    
    // Update statistics
    stats[shortcode].clicks.push(clickData);
    
    // Daily stats
    const dateKey = now.split('T')[0];
    stats[shortcode].dailyStats[dateKey] = (stats[shortcode].dailyStats[dateKey] || 0) + 1;
    
    // Referrer stats
    const referrerDomain = referrer === 'Direct' ? 'Direct' : new URL(referrer).hostname;
    stats[shortcode].referrers[referrerDomain] = (stats[shortcode].referrers[referrerDomain] || 0) + 1;
    
    await Log('backend', 'info', 'url-shortener', `Redirect: ${shortcode} -> ${urlData.originalUrl} (Click #${urlData.clicks})`);
    
    // Redirect to original URL
    res.redirect(301, urlData.originalUrl);
    
  } catch (error) {
    await Log('backend', 'error', 'url-shortener', `Error processing redirect: ${error.message}`);
    res.status(500).json({
      error: 'Internal server error during redirect.',
      code: 'INTERNAL_ERROR'
    });
  }
});

// GET /api/:shortcode/stats - Get URL statistics
app.get('/api/:shortcode/stats', async (req, res) => {
  try {
    const { shortcode } = req.params;
    
    if (!shortcode || !isAlphanumeric(shortcode)) {
      return res.status(400).json({
        error: 'Invalid shortcode format.',
        code: 'INVALID_SHORTCODE'
      });
    }
    
    const urlData = urls[shortcode];
    const urlStats = stats[shortcode];
    
    if (!urlData || !urlStats) {
      return res.status(404).json({
        error: 'Short URL not found.',
        code: 'NOT_FOUND'
      });
    }
    
    const response = {
      shortcode,
      originalUrl: urlData.originalUrl,
      shortUrl: `${BASE_URL}/${shortcode}`,
      title: urlData.title,
      description: urlData.description,
      created: urlData.created,
      expiry: urlData.expiry,
      isExpired: isExpired(urlData.expiry),
      totalClicks: urlData.clicks,
      lastClicked: urlData.lastClicked,
      analytics: {
        dailyStats: urlStats.dailyStats,
        referrers: urlStats.referrers,
        countries: urlStats.countries,
        recentClicks: urlData.clickDetails.slice(-10) // Last 10 clicks
      }
    };
    
    res.json({
      success: true,
      data: response
    });
    
  } catch (error) {
    await Log('url-shortener', 'error', 'stats', `Error retrieving stats: ${error.message}`);
    res.status(500).json({
      error: 'Internal server error while retrieving statistics.',
      code: 'INTERNAL_ERROR'
    });
  }
});

// GET /api/stats - Get overall statistics
app.get('/api/stats', async (req, res) => {
  try {
    const totalUrls = Object.keys(urls).length;
    const activeUrls = Object.keys(urls).filter(code => !isExpired(urls[code].expiry)).length;
    const expiredUrls = totalUrls - activeUrls;
    const totalClicks = Object.values(urls).reduce((sum, url) => sum + url.clicks, 0);
    
    const topUrls = Object.entries(urls)
      .map(([code, data]) => ({
        shortcode: code,
        originalUrl: data.originalUrl,
        clicks: data.clicks,
        created: data.created
      }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 10);
    
    res.json({
      success: true,
      data: {
        overview: {
          totalUrls,
          activeUrls,
          expiredUrls,
          totalClicks
        },
        topUrls
      }
    });
    
  } catch (error) {
    await Log('url-shortener', 'error', 'stats', `Error retrieving overall stats: ${error.message}`);
    res.status(500).json({
      error: 'Internal server error while retrieving statistics.',
      code: 'INTERNAL_ERROR'
    });
  }
});

// DELETE /api/:shortcode - Delete a short URL
app.delete('/api/:shortcode', async (req, res) => {
  try {
    const { shortcode } = req.params;
    
    if (!shortcode || !isAlphanumeric(shortcode)) {
      return res.status(400).json({
        error: 'Invalid shortcode format.',
        code: 'INVALID_SHORTCODE'
      });
    }
    
    if (!urls[shortcode]) {
      return res.status(404).json({
        error: 'Short URL not found.',
        code: 'NOT_FOUND'
      });
    }
    
    const originalUrl = urls[shortcode].originalUrl;
    delete urls[shortcode];
    delete stats[shortcode];
    
    await Log('url-shortener', 'info', 'delete', `Short URL deleted: ${shortcode} -> ${originalUrl}`);
    
    res.json({
      success: true,
      message: 'Short URL deleted successfully.',
      data: {
        shortcode,
        originalUrl
      }
    });
    
  } catch (error) {
    await Log('url-shortener', 'error', 'delete', `Error deleting short URL: ${error.message}`);
    res.status(500).json({
      error: 'Internal server error while deleting short URL.',
      code: 'INTERNAL_ERROR'
    });
  }
});

// PUT /api/:shortcode/extend - Extend URL validity
app.put('/api/:shortcode/extend', async (req, res) => {
  try {
    const { shortcode } = req.params;
    const { additionalMinutes } = req.body;
    
    if (!shortcode || !isAlphanumeric(shortcode)) {
      return res.status(400).json({
        error: 'Invalid shortcode format.',
        code: 'INVALID_SHORTCODE'
      });
    }
    
    if (!additionalMinutes || additionalMinutes < 1 || additionalMinutes > 525600) {
      return res.status(400).json({
        error: 'Additional minutes must be between 1 and 525600 (1 year).',
        code: 'INVALID_EXTENSION'
      });
    }
    
    const urlData = urls[shortcode];
    
    if (!urlData) {
      return res.status(404).json({
        error: 'Short URL not found.',
        code: 'NOT_FOUND'
      });
    }
    
    const currentExpiry = new Date(urlData.expiry);
    const newExpiry = new Date(currentExpiry.getTime() + (additionalMinutes * 60 * 1000));
    
    urlData.expiry = newExpiry.toISOString();
    urlData.validity += additionalMinutes;
    
    await Log('url-shortener', 'info', 'extend', `Short URL extended: ${shortcode} - New expiry: ${urlData.expiry}`);
    
    res.json({
      success: true,
      message: 'Short URL validity extended successfully.',
      data: {
        shortcode,
        originalUrl: urlData.originalUrl,
        newExpiry: urlData.expiry,
        additionalMinutes
      }
    });
    
  } catch (error) {
    await Log('url-shortener', 'error', 'extend', `Error extending short URL: ${error.message}`);
    res.status(500).json({
      error: 'Internal server error while extending short URL.',
      code: 'INTERNAL_ERROR'
    });
  }
});

// GET /api/urls - List all URLs (admin endpoint)
app.get('/api/urls', async (req, res) => {
  try {
    const { page = 1, limit = 10, status = 'all' } = req.query;
    const skip = (page - 1) * limit;
    
    let filteredUrls = Object.entries(urls);
    
    if (status === 'active') {
      filteredUrls = filteredUrls.filter(([code, data]) => !isExpired(data.expiry));
    } else if (status === 'expired') {
      filteredUrls = filteredUrls.filter(([code, data]) => isExpired(data.expiry));
    }
    
    const total = filteredUrls.length;
    const paginatedUrls = filteredUrls
      .slice(skip, skip + parseInt(limit))
      .map(([code, data]) => ({
        shortcode: code,
        originalUrl: data.originalUrl,
        shortUrl: `${BASE_URL}/${code}`,
        title: data.title,
        created: data.created,
        expiry: data.expiry,
        isExpired: isExpired(data.expiry),
        clicks: data.clicks,
        lastClicked: data.lastClicked
      }));
    
    res.json({
      success: true,
      data: {
        urls: paginatedUrls,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
    
  } catch (error) {
    await Log('url-shortener', 'error', 'list', `Error listing URLs: ${error.message}`);
    res.status(500).json({
      error: 'Internal server error while listing URLs.',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  Log('url-shortener', 'error', 'unhandled', `Unhandled error: ${err.message}`)
    .catch(console.error);
  
  res.status(500).json({
    error: 'Internal server error.',
    code: 'INTERNAL_ERROR'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found.',
    code: 'NOT_FOUND',
    availableEndpoints: [
      'GET /',
      'GET /health',
      'POST /api/shorten',
      'GET /:shortcode',
      'GET /api/:shortcode/stats',
      'DELETE /api/:shortcode',
      'PUT /api/:shortcode/extend',
      'GET /api/stats',
      'GET /api/urls'
    ]
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 URL Shortener Microservice running at ${BASE_URL}`);
  console.log(`📊 Health check available at ${BASE_URL}/health`);
  console.log(`📖 API documentation available at ${BASE_URL}/`);
  
  Log('backend', 'info', 'url-shortener', `URL Shortener service started on port ${PORT}`)
    .catch(err => console.error('Logging error:', err.message));
});

module.exports = app;
