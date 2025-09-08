const express = require('express');
const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ message: 'Server is running', status: 'ok' });
});

const PORT = 3001;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`Test server running on http://127.0.0.1:${PORT}`);
});

// Keep the process alive
process.on('SIGINT', () => {
  console.log('Server shutting down...');
  process.exit(0);
});
