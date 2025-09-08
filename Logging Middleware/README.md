# Campus Logs - MERN Stack Project

A full-stack MERN application with a reusable logging middleware that sends logs to an external evaluation service.

## 🏗️ Project Structure

```
Logging Middleware/
├── backend/                 # Node.js + Express + MongoDB
│   ├── config/
│   │   └── db.js           # MongoDB connection
│   ├── controller/
│   │   └── logController.js # HTTP request handlers
│   ├── middleware/
│   │   └── logMiddleware.js # Reusable Log function
│   ├── route/
│   │   └── logRoutes.js    # API routes
│   ├── service/
│   │   └── logService.js   # Business logic layer
│   ├── .env                # Environment variables
│   ├── package.json
│   └── server.js           # Express server entry point
├── frontend/               # React Application
│   ├── public/
│   ├── src/
│   │   ├── LogForm.js      # Main form component
│   │   ├── LogForm.css     # Form styling
│   │   ├── App.js          # Main App component
│   │   └── App.css         # Global styles
│   └── package.json
└── README.md              # This file
```

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (running on localhost:27017)
- npm or yarn

### Installation & Setup

1. **Clone/Download the project**
   ```bash
   cd "Logging Middleware"
   ```

2. **Setup Backend**
   ```bash
   cd backend
   npm install
   
   # Configure environment variables
   # Edit .env file and update API_TOKEN with your actual token
   
   # Start MongoDB (if not already running)
   # Start backend server
   npm run dev
   ```

3. **Setup Frontend**
   ```bash
   cd ../frontend
   npm install
   npm start
   ```

4. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - Health Check: http://localhost:5000/health

## 🔧 Configuration

### Backend Environment Variables (.env)

```env
MONGO_URI=mongodb://127.0.0.1:27017/campusLogs
API_TOKEN=your_actual_api_token_here
PORT=5000
```

**🚨 IMPORTANT**: The API token should be provided in your assignment documents or by your instructor. Look for:
- Assignment PDF/instructions
- Course materials or announcements  
- Email from instructor
- Assignment submission portal

**Getting 401 Unauthorized Error?** See [API_TOKEN_SETUP.md](API_TOKEN_SETUP.md) for detailed configuration instructions.

**No API Token Available?** See [MOCK_DEVELOPMENT.md](MOCK_DEVELOPMENT.md) for testing with a mock service.

## 📊 API Endpoints

### Backend Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API information |
| GET | `/health` | Health check |
| POST | `/api/logs` | Send log to external service |
| GET | `/api/logs/options` | Get valid dropdown options |

### POST /api/logs

**Request Body:**
```json
{
  "stack": "backend",
  "level": "error", 
  "package": "handler",
  "message": "received string, expected bool"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Log sent successfully",
  "data": {
    "logID": "a4aad02e-19d0-4153-86d9-58bf55d7c402",
    "message": "log created successfully"
  }
}
```

## 🎯 Logging Middleware Specification

### Function Signature
```javascript
Log(stack, level, package, message)
```

### Valid Values

**Stack:** `backend`, `frontend`

**Level:** `debug`, `info`, `warn`, `error`, `fatal`

**Packages:**
- **Backend only:** `cache`, `controller`, `cron_job`, `db`, `domain`, `handler`, `repository`, `route`, `service`
- **Frontend only:** `component`, `hook`, `page`, `state`, `style`
- **Both:** `auth`, `config`, `middleware`, `utils`

### Usage Examples

```javascript
// Backend examples
const { Log } = require('./middleware/logMiddleware');

// Error in backend handler
await Log("backend", "error", "handler", "received string, expected bool");

// Fatal DB error
await Log("backend", "fatal", "db", "Critical database connection failure.");

// Info log from service
await Log("backend", "info", "service", "User authentication successful");
```

## 🖥️ Frontend Features

- **Dynamic Form**: Stack selection determines available packages
- **Real-time Validation**: Client-side validation before submission
- **Response Display**: Shows success/error messages with log details
- **Options Reference**: Displays all valid options for easy reference
- **Responsive Design**: Works on desktop and mobile devices

## 🧪 Testing

### Manual Testing Steps

1. **Start both servers** (backend on :5000, frontend on :3000)
2. **Open frontend** at http://localhost:3000
3. **Fill out the form:**
   - Select Stack: `backend`
   - Select Level: `error`
   - Select Package: `handler`
   - Message: `Test error message`
4. **Submit the form**
5. **Verify response** shows success with logID

### API Testing with curl

```bash
# Test log submission
curl -X POST http://localhost:5000/api/logs \
  -H "Content-Type: application/json" \
  -d '{
    "stack": "backend",
    "level": "error",
    "package": "handler", 
    "message": "Test message from curl"
  }'

# Test options endpoint
curl http://localhost:5000/api/logs/options
```

## 🔍 Troubleshooting

### Common Issues

1. **Backend won't start**
   - Check if MongoDB is running
   - Verify PORT 5000 is available
   - Check .env file configuration

2. **Frontend can't connect to backend**
   - Verify backend is running on port 5000
   - Check CORS configuration
   - Ensure no firewall blocking

3. **External API errors**
   - Verify API_TOKEN is correct
   - Check network connectivity
   - Ensure external service is available

4. **Validation errors**
   - Check valid values in middleware
   - Verify request body format
   - Check parameter types

### Log Files

Backend logs are output to console. In production, consider using a logging service or file-based logging.

## 🔒 Security Considerations

- API token is stored in environment variables
- Input validation on both client and server
- CORS configured for localhost development
- Request timeout configured for external API calls

## 📝 Development Notes

- **No TypeScript**: Project uses vanilla JavaScript as specified
- **No Tailwind**: Custom CSS styling used
- **Modular Architecture**: Clean separation of concerns
- **Error Handling**: Comprehensive error handling throughout
- **Validation**: Both client-side and server-side validation

## 🚀 Production Deployment

For production deployment:

1. Update CORS origins in `server.js`
2. Set NODE_ENV=production
3. Use process manager (PM2)
4. Configure proper MongoDB URI
5. Use environment-specific API tokens
6. Build React app for production

```bash
# Build frontend for production
cd frontend
npm run build

# Serve built files with backend or dedicated server
```
