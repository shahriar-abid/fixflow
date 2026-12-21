const path = require('path');
const express = require('express');
const cors = require('cors');

const AppError = require('./shared/AppError');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use('/api/dispatch/calendar/connect', cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'FixFlow API is running' });
});

// Common
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/buildings', require('./modules/buildings/building.routes'));
app.use('/api/users', require('./modules/users/user.routes'));
app.use('/api/notifications', require('./modules/notifications/notification.routes'));

app.use('/api/maintenance-posts', require('./modules/maintenancePost.routes'));

// Member-1
app.use('/api/requests', require('./modules/requests/request.routes'));
app.use('/api/comments', require('./modules/comments/comment.routes'));
app.use('/api/telegram', require('./modules/telegram/telegram.routes'));

app.use('/api/inspections', require('./modules/inspections/inspection.routes'));

// Member-3
app.use('/api/assets', require('./modules/assets/asset.routes'));
app.use('/api/parts', require('./modules/parts/part.routes'));
app.use('/api/community', require('./modules/community/community.routes'));
app.use('/api/home', require('./modules/home/home.routes'));
app.use('/api/money', require('./modules/money/money.routes'));
app.use('/api/move-in', require('./modules/moveIn/moveIn.routes'));

// Member-4
app.use('/api/vendors', require('./modules/vendors/vendor.routes'));
app.use('/api/quotes', require('./modules/quotes/quote.routes'));
app.use('/api/costs', require('./modules/costs/cost.routes'));
app.use('/api/ai', require('./modules/ai/ai.routes'));
app.use('/api/analytics', require('./modules/analytics/analytics.routes'));

// Member-2
app.use('/api/dispatch', require('./modules/dispatch/dispatch.routes'));

app.get('/api/google/callback', require('./modules/dispatch/dispatch.controller').googleCallback);

// in production this server also sends the built React site (client/dist)
if (process.env.NODE_ENV === 'production') {
  const distFolder = path.join(__dirname, '../client/dist');
  app.use(express.static(distFolder));

  // any other page address: send the React app, its router shows the right page
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distFolder, 'index.html'));
  });
}

// unknown URL
app.use((req, res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

// must be last
app.use(errorHandler);

module.exports = app;
