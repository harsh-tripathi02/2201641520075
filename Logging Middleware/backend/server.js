const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const logRoutes = require('./route/logRoutes');

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api', logRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Default route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Campus Logs Backend API',
    endpoints: {
      'POST /api/logs': 'Send log to external service',
      'GET /api/logs/options': 'Get valid dropdown options',
      'GET /health': 'Health check'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Handle 404 routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`Server running on http://127.0.0.1:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`MongoDB URI: ${process.env.MONGO_URI}`);
  
  // Check API token configuration
  if (!process.env.API_TOKEN || 
      process.env.API_TOKEN === 'your_provided_token_here' || 
      process.env.API_TOKEN === 'Bearer_Token_Please_Replace_With_Actual_Token') {
    console.log('⚠️  WARNING: API_TOKEN not configured properly!');
    console.log('📋 Please update the API_TOKEN in .env file with your actual token');
    console.log('📖 See API_TOKEN_SETUP.md for configuration instructions');
  } else {
    console.log('✅ API_TOKEN configured');
  }
});
