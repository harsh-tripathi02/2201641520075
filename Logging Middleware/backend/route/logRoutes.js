const express = require('express');
const LogController = require('../controller/logController');

const router = express.Router();

/**
 * POST /api/logs
 * Send a log to the external logging service
 * Body: { stack, level, package, message }
 */
router.post('/logs', LogController.sendLog);

/**
 * GET /api/logs/options
 * Get valid options for form dropdowns
 */
router.get('/logs/options', LogController.getValidOptions);

module.exports = router;
