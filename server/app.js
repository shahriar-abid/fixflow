// The Express app: global middleware, then every module's router, then errors.
const express = require('express');
const cors = require('cors');

const AppError = require('./shared/AppError');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'FixFlow API is running' });
});

// Common modules
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/properties', require('./modules/properties/property.routes'));

// Member-1
app.use('/api/requests', require('./modules/requests/request.routes'));

// Each other member adds their router here

// Unknown URL
app.use((req, res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

// Must be last
app.use(errorHandler);

module.exports = app;
