const axios = require('axios');

// Valid values for each parameter
const VALID_STACKS = ['backend', 'frontend'];
const VALID_LEVELS = ['debug', 'info', 'warn', 'error', 'fatal'];
const BACKEND_PACKAGES = ['cache', 'controller', 'cron_job', 'db', 'domain', 'handler', 'repository', 'route', 'service'];
const FRONTEND_PACKAGES = ['component', 'hook', 'page', 'state', 'style'];
const COMMON_PACKAGES = ['auth', 'config', 'middleware', 'utils'];

/**
 * Logging middleware function that sends logs to external service
 * @param {string} stack - Must be 'backend' or 'frontend'
 * @param {string} level - Must be 'debug', 'info', 'warn', 'error', or 'fatal'
 * @param {string} package - Must be valid package name based on stack
 * @param {string} message - Log message content
 * @returns {Promise<Object>} Response from logging service
 */
const Log = async (stack, level, packageName, message) => {
  try {
    // Validate stack
    if (!VALID_STACKS.includes(stack)) {
      throw new Error(`Invalid stack: '${stack}'. Must be one of: ${VALID_STACKS.join(', ')}`);
    }

    // Validate level
    if (!VALID_LEVELS.includes(level)) {
      throw new Error(`Invalid level: '${level}'. Must be one of: ${VALID_LEVELS.join(', ')}`);
    }

    // Validate package based on stack
    let validPackages = [...COMMON_PACKAGES];
    if (stack === 'backend') {
      validPackages = [...validPackages, ...BACKEND_PACKAGES];
    } else if (stack === 'frontend') {
      validPackages = [...validPackages, ...FRONTEND_PACKAGES];
    }

    if (!validPackages.includes(packageName)) {
      throw new Error(`Invalid package: '${packageName}' for stack '${stack}'. Must be one of: ${validPackages.join(', ')}`);
    }

    // Validate message
    if (!message || typeof message !== 'string') {
      throw new Error('Message must be a non-empty string');
    }

    // Validate API token configuration
    if (!process.env.API_TOKEN || process.env.API_TOKEN === 'your_provided_token_here' || process.env.API_TOKEN === 'Bearer_Token_Please_Replace_With_Actual_Token') {
      throw new Error('API_TOKEN not configured. Please set a valid API token in the .env file.');
    }

    // Prepare request body
    const requestBody = {
      stack: stack,
      level: level,
      package: packageName,
      message: message
    };

    // Make POST request to external logging service
    const response = await axios.post(
      'http://20.244.56.144/evaluation-service/logs',
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${process.env.API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 second timeout
      }
    );

    console.log('Log sent successfully:', response.data);
    return response.data;

  } catch (error) {
    if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const data = error.response.data;
      
      console.error('Logging service error:', status, data);
      
      if (status === 401) {
        throw new Error('Authentication failed: Invalid or missing API token. Please check your API_TOKEN in the .env file.');
      } else if (status === 400) {
        throw new Error(`Bad request: ${data.message || 'Invalid request format'}`);
      } else if (status === 403) {
        throw new Error('Access forbidden: API token does not have required permissions.');
      } else if (status === 429) {
        throw new Error('Rate limit exceeded: Too many requests to logging service.');
      } else {
        throw new Error(`Logging service error: ${status} - ${JSON.stringify(data)}`);
      }
    } else if (error.request) {
      // Request was made but no response received
      console.error('No response from logging service:', error.message);
      throw new Error('External logging service is not accessible. Please check your network connection.');
    } else {
      // Something else happened
      console.error('Error sending log:', error.message);
      throw error;
    }
  }
};

module.exports = { Log };
