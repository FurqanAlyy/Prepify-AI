require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { env } = require('./config/env');
const connectDB = require('./config/db');
const healthRoute = require('./routes/healthRoute');
const authRoute = require('./routes/authRoute');
const sessionRoute   = require('./routes/sessionRoute');
const questionRoute  = require('./routes/questionRoute');
const analyticsRoute = require('./routes/analyticsRoute');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Database
connectDB();

// Security headers
app.use(helmet());

// Render health probes reach this endpoint without a browser Origin header.
app.use('/api/health', healthRoute);

// CORS — strict allowlist; CLIENT_URL must be set in production
const ALLOWED_ORIGINS = env.CLIENT_URL
  ? env.CLIENT_URL.split(',').map((o) => o.trim())
  : ['http://localhost:5173'];

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow server-to-server / curl in dev; block unknown origins in prod
      if (!origin && env.NODE_ENV !== 'production') return cb(null, true);
      if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin "${origin}" not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// HTTP request logger (skip in test env)
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'development' ? 'dev' : 'combined'));
}

// Rate limiter for application API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests — please try again later.' },
});
app.use('/api', apiLimiter);

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  res.status(503).json({ success: false, message: 'Database unavailable. Please try again shortly.' });
});
app.use('/api/auth', authRoute);
app.use('/api/sessions', sessionRoute);
app.use('/api/sessions/:id/questions', questionRoute);
app.use('/api/analytics',             analyticsRoute);

// ── Error handling ──────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

const PORT = env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} [${env.NODE_ENV}]`);
});

module.exports = app;
