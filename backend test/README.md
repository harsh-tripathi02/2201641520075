# URL Shortener Microservice

A complete, production-ready URL shortener microservice built with Node.js and Express. Features include custom short codes, analytics, security, rate limiting, and data persistence.

## Features

- 🔗 **URL Shortening**: Convert long URLs into short, shareable links
- 🎯 **Custom Short Codes**: Create personalized short codes
- ⏰ **URL Expiration**: Set custom validity periods for URLs
- 📊 **Analytics**: Detailed click tracking and statistics
- 🔒 **Security**: Rate limiting, input validation, and security headers
- 💾 **Data Persistence**: File-based storage with automatic saving
- 🧹 **Auto Cleanup**: Automatic removal of expired URLs
- 🚀 **Production Ready**: Error handling, logging, and monitoring

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone or download the project
2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy environment configuration:
   ```bash
   cp .env.example .env
   ```

4. Start the server:
   ```bash
   npm start
   ```

   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

The service will be available at `http://localhost:3000`

### Quick Test

```bash
# Create a short URL
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.google.com", "validity": 60}'

# Use the returned shortcode to access the URL
curl -L http://localhost:3000/[shortcode]
```

## API Documentation

### Base URL
```
http://localhost:3000
```

### Endpoints

#### 1. Create Short URL
```http
POST /api/shorten
```

**Request Body:**
```json
{
  "url": "https://example.com",           // Required: URL to shorten
  "validity": 30,                        // Optional: Validity in minutes (default: 30)
  "customCode": "mycode",                // Optional: Custom short code
  "title": "My Website",                 // Optional: URL title
  "description": "My awesome website"    // Optional: URL description
}
```

**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "shortcode": "abc123",
    "originalUrl": "https://example.com",
    "shortUrl": "http://localhost:3000/abc123",
    "created": "2025-09-08T10:30:00.000Z",
    "expiry": "2025-09-08T11:00:00.000Z",
    "validityMinutes": 30
  }
}
```

#### 2. Redirect to Original URL
```http
GET /:shortcode
```

Returns a 301 redirect to the original URL and tracks the click.

#### 3. Get URL Statistics
```http
GET /api/:shortcode/stats
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "shortcode": "abc123",
    "originalUrl": "https://example.com",
    "shortUrl": "http://localhost:3000/abc123",
    "title": "My Website",
    "created": "2025-09-08T10:30:00.000Z",
    "expiry": "2025-09-08T11:00:00.000Z",
    "isExpired": false,
    "totalClicks": 5,
    "lastClicked": "2025-09-08T10:45:00.000Z",
    "analytics": {
      "dailyStats": {
        "2025-09-08": 5
      },
      "referrers": {
        "Direct": 3,
        "google.com": 2
      },
      "recentClicks": [...]
    }
  }
}
```

#### 4. Delete Short URL
```http
DELETE /api/:shortcode
```

#### 5. Extend URL Validity
```http
PUT /api/:shortcode/extend
```

**Request Body:**
```json
{
  "additionalMinutes": 60
}
```

#### 6. Get Overall Statistics
```http
GET /api/stats
```

#### 7. List All URLs (Admin)
```http
GET /api/urls?page=1&limit=10&status=active
```

#### 8. Health Check
```http
GET /health
```

#### 9. API Documentation
```http
GET /
```

## Configuration

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
PORT=3000
HOSTNAME=localhost
BASE_URL=http://localhost:3000
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

### Rate Limiting

- **General**: 100 requests per 15 minutes per IP
- **URL Creation**: 10 requests per minute per IP

### Validation Rules

- **URLs**: Must be valid HTTP/HTTPS URLs
- **Validity**: 1 minute to 1 year (525,600 minutes)
- **Custom Codes**: 3-20 characters, alphanumeric plus hyphens and underscores
- **Auto-generated Codes**: 4-8 characters, alphanumeric

## Testing

Run the test suite:

```bash
npm test
```

This will test all endpoints and functionality. Make sure the server is running before running tests.

### Manual Testing Examples

```bash
# 1. Create a short URL
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.github.com", "validity": 120, "title": "GitHub"}'

# 2. Access the short URL (replace 'abc123' with actual shortcode)
curl -L http://localhost:3000/abc123

# 3. Get statistics
curl http://localhost:3000/api/abc123/stats

# 4. Create with custom shortcode
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.google.com", "customCode": "google", "validity": 60}'

# 5. Get overall stats
curl http://localhost:3000/api/stats

# 6. Health check
curl http://localhost:3000/health
```

## Data Storage

The service uses file-based storage for simplicity:

- `data/urls.json`: URL mappings and metadata
- `data/stats.json`: Analytics and click data

Data is automatically saved every 30 seconds and on application shutdown.

## Security Features

- **Rate Limiting**: Prevents abuse
- **Input Validation**: Validates all inputs
- **Security Headers**: Uses Helmet.js for security headers
- **CORS**: Configurable CORS policy
- **URL Validation**: Prevents malicious URLs

## Logging

The service integrates with the logging middleware from your main project. All requests, responses, and important events are logged.

## Error Handling

All errors return structured JSON responses:

```json
{
  "error": "Description of the error",
  "code": "ERROR_CODE"
}
```

Common error codes:
- `INVALID_URL`: Invalid URL format
- `SHORTCODE_EXISTS`: Custom shortcode already exists
- `NOT_FOUND`: Shortcode doesn't exist
- `EXPIRED`: URL has expired
- `RATE_LIMITED`: Too many requests

## Production Deployment

1. Set environment variables for production
2. Use a process manager like PM2
3. Set up reverse proxy (nginx)
4. Configure proper logging
5. Set up monitoring and health checks
6. Consider using a database for data persistence

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions, please create an issue in the repository.
