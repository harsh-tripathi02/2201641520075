const { Log } = require('../middleware/logMiddleware');

/**
 * Service layer for handling log operations
 */
class LogService {
  /**
   * Send log using the logging middleware
   * @param {Object} logData - Log data containing stack, level, package, and message
   * @returns {Promise<Object>} Response from logging service
   */
  static async sendLog(logData) {
    try {
      const { stack, level, package: packageName, message } = logData;
      
      // Call the Log middleware function
      const result = await Log(stack, level, packageName, message);
      
      return {
        success: true,
        data: result,
        message: 'Log sent successfully'
      };
    } catch (error) {
      console.error('LogService error:', error.message);
      
      return {
        success: false,
        error: error.message,
        message: 'Failed to send log'
      };
    }
  }

  /**
   * Get valid options for dropdowns
   * @returns {Object} Valid options for stack, level, and packages
   */
  static getValidOptions() {
    return {
      stacks: ['backend', 'frontend'],
      levels: ['debug', 'info', 'warn', 'error', 'fatal'],
      packages: {
        backend: ['cache', 'controller', 'cron_job', 'db', 'domain', 'handler', 'repository', 'route', 'service', 'auth', 'config', 'middleware', 'utils'],
        frontend: ['component', 'hook', 'page', 'state', 'style', 'auth', 'config', 'middleware', 'utils']
      }
    };
  }
}

module.exports = LogService;
