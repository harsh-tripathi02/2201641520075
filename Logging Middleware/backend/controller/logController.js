const LogService = require('../service/logService');

/**
 * Controller for handling log-related HTTP requests
 */
class LogController {
  /**
   * Handle POST request to send log
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async sendLog(req, res) {
    try {
      const { stack, level, package: packageName, message } = req.body;

      // Validate required fields
      if (!stack || !level || !packageName || !message) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: stack, level, package, and message are required'
        });
      }

      // Use service to send log
      const result = await LogService.sendLog({
        stack,
        level,
        package: packageName,
        message
      });

      if (result.success) {
        return res.status(200).json({
          success: true,
          message: result.message,
          data: result.data
        });
      } else {
        return res.status(400).json({
          success: false,
          message: result.message,
          error: result.error
        });
      }

    } catch (error) {
      console.error('LogController error:', error.message);
      
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error.message
      });
    }
  }

  /**
   * Get valid options for form dropdowns
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getValidOptions(req, res) {
    try {
      const options = LogService.getValidOptions();
      
      return res.status(200).json({
        success: true,
        data: options
      });
    } catch (error) {
      console.error('LogController error getting options:', error.message);
      
      return res.status(500).json({
        success: false,
        message: 'Failed to get valid options',
        error: error.message
      });
    }
  }
}

module.exports = LogController;
