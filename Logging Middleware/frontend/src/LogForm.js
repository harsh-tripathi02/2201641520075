import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './LogForm.css';

const LogForm = () => {
  const [formData, setFormData] = useState({
    stack: '',
    level: '',
    package: '',
    message: ''
  });

  const [validOptions, setValidOptions] = useState({
    stacks: [],
    levels: [],
    packages: {
      backend: [],
      frontend: []
    }
  });

  const [response, setResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Base URL for API calls
  const API_BASE_URL = 'http://localhost:5000/api';

  // Fetch valid options on component mount
  useEffect(() => {
    fetchValidOptions();
  }, []);

  const fetchValidOptions = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/logs/options`);
      if (response.data.success) {
        setValidOptions(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching valid options:', error);
      setError('Failed to load form options. Please ensure the backend server is running.');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Reset package when stack changes
    if (name === 'stack') {
      setFormData(prev => ({
        ...prev,
        [name]: value,
        package: '' // Reset package selection
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setResponse(null);

    try {
      // Validate form data
      if (!formData.stack || !formData.level || !formData.package || !formData.message.trim()) {
        throw new Error('All fields are required');
      }

      // Send log data to backend
      const response = await axios.post(`${API_BASE_URL}/logs`, {
        stack: formData.stack,
        level: formData.level,
        package: formData.package,
        message: formData.message.trim()
      });

      if (response.data.success) {
        setResponse({
          type: 'success',
          message: 'Log sent successfully!',
          data: response.data.data
        });
        
        // Reset form
        setFormData({
          stack: '',
          level: '',
          package: '',
          message: ''
        });
      } else {
        throw new Error(response.data.message || 'Failed to send log');
      }

    } catch (error) {
      console.error('Error sending log:', error);
      
      let errorMessage = 'Failed to send log';
      
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 401) {
          errorMessage = '🔐 Authentication Error: Invalid API token configured on server. Please contact administrator.';
        } else if (status === 400) {
          errorMessage = `📝 Validation Error: ${data.error || data.message || 'Invalid request format'}`;
        } else if (status === 500) {
          errorMessage = `🔧 Server Error: ${data.message || 'Internal server error'}`;
        } else if (data?.error) {
          errorMessage = data.error;
        } else if (data?.message) {
          errorMessage = data.message;
        } else {
          errorMessage = `HTTP ${status} Error`;
        }
      } else if (error.request) {
        errorMessage = '🌐 Network Error: Cannot connect to backend server. Please ensure it is running on port 5000.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setResponse({
        type: 'error',
        message: errorMessage
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Get available packages based on selected stack
  const getAvailablePackages = () => {
    if (!formData.stack || !validOptions.packages) {
      return [];
    }
    return validOptions.packages[formData.stack] || [];
  };

  return (
    <div className="log-form-container">
      <div className="log-form-card">
        <h2>Campus Logs - Send Log</h2>
        <p className="form-description">
          Submit logs to the external logging service through our backend API
        </p>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="log-form">
          {/* Stack Selection */}
          <div className="form-group">
            <label htmlFor="stack">Stack *</label>
            <select
              id="stack"
              name="stack"
              value={formData.stack}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Stack</option>
              {validOptions.stacks.map(stack => (
                <option key={stack} value={stack}>
                  {stack.charAt(0).toUpperCase() + stack.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Level Selection */}
          <div className="form-group">
            <label htmlFor="level">Level *</label>
            <select
              id="level"
              name="level"
              value={formData.level}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Level</option>
              {validOptions.levels.map(level => (
                <option key={level} value={level}>
                  {level.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* Package Selection */}
          <div className="form-group">
            <label htmlFor="package">Package *</label>
            <select
              id="package"
              name="package"
              value={formData.package}
              onChange={handleInputChange}
              required
              disabled={!formData.stack}
            >
              <option value="">
                {!formData.stack ? 'Select Stack First' : 'Select Package'}
              </option>
              {getAvailablePackages().map(pkg => (
                <option key={pkg} value={pkg}>
                  {pkg.charAt(0).toUpperCase() + pkg.slice(1).replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          {/* Message Input */}
          <div className="form-group">
            <label htmlFor="message">Message *</label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleInputChange}
              placeholder="Enter log message..."
              rows="3"
              required
            />
          </div>

          {/* Submit Button */}
          <button 
            type="submit" 
            className="submit-button"
            disabled={isLoading}
          >
            {isLoading ? 'Sending...' : 'Send Log'}
          </button>
        </form>

        {/* Response Display */}
        {response && (
          <div className={`alert alert-${response.type}`}>
            <h4>{response.type === 'success' ? '✅ Success' : '❌ Error'}</h4>
            <p>{response.message}</p>
            {response.data && (
              <div className="response-data">
                <strong>Log ID:</strong> {response.data.logID}<br />
                <strong>Service Message:</strong> {response.data.message}
              </div>
            )}
          </div>
        )}

        {/* Valid Options Display */}
        <div className="valid-options-info">
          <h3>Valid Options</h3>
          <div className="options-grid">
            <div>
              <strong>Stacks:</strong>
              <ul>
                {validOptions.stacks.map(stack => (
                  <li key={stack}>{stack}</li>
                ))}
              </ul>
            </div>
            <div>
              <strong>Levels:</strong>
              <ul>
                {validOptions.levels.map(level => (
                  <li key={level}>{level}</li>
                ))}
              </ul>
            </div>
            <div>
              <strong>Backend Packages:</strong>
              <ul>
                {validOptions.packages.backend?.map(pkg => (
                  <li key={pkg}>{pkg}</li>
                ))}
              </ul>
            </div>
            <div>
              <strong>Frontend Packages:</strong>
              <ul>
                {validOptions.packages.frontend?.map(pkg => (
                  <li key={pkg}>{pkg}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogForm;
